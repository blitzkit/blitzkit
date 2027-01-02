import type { AbstractVFS } from "@blitzkit/vfs";
import { Document, Node, Scene } from "@gltf-transform/core";
import { EXTTextureWebP } from "@gltf-transform/extensions";
import { dedup, prune } from "@gltf-transform/functions";
import { calculateMaterialScaleFactors } from "../blitz/materialScaleFactors";
import { HULL_SKELETON_PART, OMITTED_MESH_NAMES } from "../config/models";
import {
  parseHierarchies,
  Sc2ReadStream,
  ScgReadStream,
  type ComponentOf,
  type SC2,
  type ScgPolygonGroups,
} from "../streams";
import { extractMaterials } from "./materials";
import type { ModelTextures } from "./modelTextures";
import { addParticleEffect } from "./particles/gltf";
import { particleEmitters, readParticleEffect } from "./particles/read";
import { polyfillAttributes } from "./polyfillAttributes";
import { loadHierarchyMotions, Sc2ComponentHandler } from "./sc2Components";
import { replayGarage } from "./switcherStates";

// `dedup` skips images of formats it doesn't know, which WebP is without this
EXTTextureWebP.register();

/**
 * seconds an effect keeps spawning for; whatever starts it replaces the
 * effect's own repeats, and the game counts them unsigned, so 0 or less never
 * runs out
 */
function effectDuration(
  effect: ComponentOf<"ParticleEffectComponent">,
  repeats: number,
) {
  return repeats > 0 ? repeats * effect["pe.effectDuration"] : undefined;
}

export function isOmittedMesh(name: string) {
  return (
    OMITTED_MESH_NAMES.start.some((omit) => name.startsWith(omit)) ||
    OMITTED_MESH_NAMES.end.some((omit) => name.endsWith(omit))
  );
}

export async function extractModel(
  vfs: AbstractVFS,
  modelTextures: ModelTextures,
  path: string,
  isPart = false,
  preset?: string,
) {
  const sc2Path = `${path}.sc2`;
  const scgPath = `${path}.scg`;
  const sc2 = new Sc2ReadStream(
    (await vfs.file(sc2Path)).buffer as ArrayBuffer,
  ).sc2();
  const scg = new ScgReadStream(
    (await vfs.file(scgPath)).buffer as ArrayBuffer,
  ).scg();
  const document = new Document();
  const scene = document.createScene();
  const buffer = document.createBuffer();
  const scaleFactors = isPart ? undefined : materialScaleFactors(sc2, scg);
  const materials = await extractMaterials(
    document,
    sc2,
    modelTextures,
    path,
    undefined,
    scaleFactors,
  );
  const garage = replayGarage(sc2, preset);

  const handler = new Sc2ComponentHandler({
    document,
    buffer,
    scg,
    render: { kind: "visual", materials, isPart },
    garage,
    skeleton: isPart
      ? { motions: await loadHierarchyMotions(vfs, path, sc2) }
      : undefined,
  });

  parseHierarchies<Scene | Node>(
    sc2["#hierarchy"],
    scene,
    (hierarchy, components, parent) => {
      if (isOmittedMesh(hierarchy.name)) return;

      const node = document.createNode(hierarchy.name);

      handler.handle(hierarchy, components, node);
      parent.addChild(node);

      return node;
    },
  );

  handler.resolveJointBindings();

  const emitters = particleEmitters(sc2);

  for (const [node, effect, repeats] of handler.particleEffects) {
    const read = readParticleEffect(effect, emitters, true);

    if (read.length === 0) continue;

    await addParticleEffect(document, vfs, node, {
      delay: 0,
      duration: effectDuration(effect, repeats),
      emitters: read,
    });
  }

  scene.addChild(document.createNode("test"));

  await document.transform(prune({ keepAttributes: true }), dedup());

  // parts aren't batched so their bones can animate
  if (!isPart) polyfillAttributes(document, buffer);

  return document;
}

function materialScaleFactors(sc2: SC2, scg: ScgPolygonGroups) {
  const hullSkeletonParts: string[] = [];

  parseHierarchies(sc2["#hierarchy"], null, (hierarchy) => {
    if (HULL_SKELETON_PART.test(hierarchy.name)) {
      hullSkeletonParts.push(hierarchy.name);
    }

    return null;
  });

  return calculateMaterialScaleFactors(sc2, scg, hullSkeletonParts);
}
