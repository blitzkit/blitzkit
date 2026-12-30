import { Document, NodeIO } from "@gltf-transform/core";
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
} from "@gltf-transform/extensions";
import { dedup, prune, reorder } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { BlitzkitParticleEffectExtension } from "../../../three/particles/extension";
import type { MapSceneExtras } from "../extras";
import { mapsYamlEntry } from "../mapsYamlEntry";
import { addBases } from "./bases";
import { addBorder } from "./border";
import { addExtras, readMapContext } from "./context";
import { addStandardLighting } from "./environment";
import { readSceneFog } from "./fog";
import { createGrass } from "./grass";
import { readFloats } from "./materials";
import { createParticles } from "./particles";
import { prepareScene } from "./prepareScene";
import { buildScene } from "./scene";
import { addSpawns } from "./spawns";
import { createTerrain } from "./terrain";

const DEFAULT_SHADOW_COLOR = [0.7109, 0.8169, 1];

export async function mapModelBinary(id: number) {
  const nodeIO = new NodeIO()
    .registerExtensions([...ALL_EXTENSIONS, BlitzkitParticleEffectExtension])
    .registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  const map = await mapsYamlEntry(id);
  const model = await extractMapModel(
    `Maps/${map.localName.replace(/\.sc2$/, "")}`,
    map.tags,
  );

  return nodeIO.writeBinary(model);
}

export async function extractMapModel(scenePath: string, tags?: string) {
  const document = new Document();
  const context = await readMapContext(scenePath, {
    document,
    scene: document.createScene(),
    buffer: document.createBuffer(),
  });
  const { materialNodes, textures, tiles, materials, animator, script } =
    await prepareScene(context);
  const fog = readSceneFog(context);
  const renderConfig = context.dataNodes.find(
    (node) => node["##name"] === "SceneRenderConfig",
  );

  addExtras(context.scene, {
    shadowColor:
      readFloats(renderConfig?.properties?.shadowColor, 4)?.slice(0, 3) ??
      DEFAULT_SHADOW_COLOR,
    sunDirection: fog.toLightDirection,
    fog,
  } satisfies MapSceneExtras);
  addBorder(context, tags);

  const { terrains, effectJoints } = buildScene(
    context,
    materials,
    animator,
    script,
    context.scene,
  );
  const particles = await createParticles(
    context,
    script.particlePlays,
    effectJoints,
  );

  if (particles) context.scene.addChild(particles);

  for (const { node, renderObject } of terrains) {
    const terrain = await createTerrain(
      context,
      materialNodes,
      renderObject,
      tiles,
    );

    node.addChild(terrain);
  }

  await addStandardLighting(context);

  if (terrains[0]) {
    const grass = await createGrass(
      context,
      materialNodes,
      textures,
      terrains[0].renderObject,
    );

    if (grass) context.scene.addChild(grass);
  }

  await addBases(context, tags);
  await addSpawns(context, tags);

  await MeshoptEncoder.ready;
  await document.transform(
    prune({ keepAttributes: true, keepSolidTextures: true }),
    dedup(),
    reorder({ encoder: MeshoptEncoder, target: "size" }),
  );

  document
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
    });

  return document;
}
