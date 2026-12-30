import type { ComponentOf, Hierarchy } from "@blitzkit/core";
import type { Node } from "@gltf-transform/core";
import { times } from "lodash-es";
import { Quaternion } from "three";
import { addParticleEffect } from "../../../three/particles/gltf";
import {
  particleEmitters,
  readParticleEffect,
  readParticlePlayback,
} from "../../../three/particles/read";
import { sc2ToGltfRotation, sc2ToGltfScale } from "../../blitzkit/sc2Axes";
import { vfs } from "../../blitzkit/vfs";
import type { MapContext } from "./context";
import { findComponent, hierarchyComponents } from "./hierarchy";
import type { ParticlePlay } from "./script";

// Effects play from nodes in glTF's axes, which the map only takes on as a whole
const gltfToSc2Rotation = sc2ToGltfRotation.clone().invert();

export async function createParticles(
  { document, sc2 }: MapContext,
  particlePlays: Map<Hierarchy, ParticlePlay>,
  effectJoints: Map<Hierarchy, Node>,
) {
  const particlesNode = document.createNode("particles");
  const emitters = particleEmitters(sc2);

  for (const [
    hierarchy,
    { time, timeVariation, repeats, stop },
  ] of particlePlays) {
    const components = hierarchyComponents(hierarchy);
    const effect = findComponent(components, "ParticleEffectComponent") as
      ComponentOf<"ParticleEffectComponent"> | undefined;
    const transform = findComponent(components, "TransformComponent");
    const lodComponent = findComponent(components, "LodComponent");

    if (!effect || !transform) continue;

    const read = readParticleEffect(effect, emitters, false);

    if (read.length === 0) continue;

    // The game moves attached ones to their joint, which their own transform is
    // then from
    const space = effectJoints.has(hierarchy) ? "local" : "world";
    const rotation = new Quaternion()
      .fromArray(transform[`tc.${space}Rotation`])
      .multiply(gltfToSc2Rotation);
    const node = document
      .createNode(hierarchy.name)
      .setTranslation(transform[`tc.${space}Translation`])
      .setRotation(rotation.toArray())
      .setScale(sc2ToGltfScale(transform[`tc.${space}Scale`]));

    const playback = readParticlePlayback(effect, repeats);

    if (stop !== null) {
      playback.duration = Math.min(playback.duration ?? Infinity, stop - time);
    }

    await addParticleEffect(document, vfs, node, {
      ...playback,

      delay: time,
      delayVariation: timeVariation,
      lodDistances: lodComponent
        ? times(4, (index) =>
            Math.min(
              lodComponent["lc.loddist"][`distance${index}`],
              Number.MAX_VALUE,
            ),
          )
        : undefined,
      emitters: read,
    });
    (effectJoints.get(hierarchy) ?? particlesNode).addChild(node);
  }

  if (particlesNode.listChildren().length === 0) return;

  return particlesNode;
}
