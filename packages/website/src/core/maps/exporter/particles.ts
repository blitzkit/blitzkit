import type { ComponentOf, Hierarchy } from "@blitzkit/core";
import { times } from "lodash-es";
import { addParticleEffect } from "../../../three/particles/gltf";
import {
  particleEmitters,
  readParticleEffect,
  readParticlePlayback,
} from "../../../three/particles/read";
import { vfs } from "../../blitzkit/vfs";
import type { MapContext } from "./context";
import { findComponent, hierarchyComponents } from "./hierarchy";
import type { ParticlePlay } from "./script";

export async function createParticles(
  { document, sc2 }: MapContext,
  particlePlays: Map<Hierarchy, ParticlePlay>,
) {
  const particlesNode = document.createNode("particles");
  const emitters = particleEmitters(sc2);

  for (const [hierarchy, { time, repeats, stop }] of particlePlays) {
    const components = hierarchyComponents(hierarchy);
    const effect = findComponent(components, "ParticleEffectComponent") as
      ComponentOf<"ParticleEffectComponent"> | undefined;
    const transform = findComponent(components, "TransformComponent");
    const lodComponent = findComponent(components, "LodComponent");

    if (!effect || !transform) continue;

    const read = readParticleEffect(effect, emitters, false);

    if (read.length === 0) continue;

    const node = document
      .createNode(hierarchy.name)
      .setTranslation(transform["tc.worldTranslation"])
      .setRotation(transform["tc.worldRotation"])
      .setScale(transform["tc.worldScale"]);

    const playback = readParticlePlayback(effect, repeats);

    if (stop !== null) {
      playback.duration = Math.min(playback.duration ?? Infinity, stop - time);
    }

    await addParticleEffect(document, vfs, node, {
      ...playback,

      delay: time,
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
    particlesNode.addChild(node);
  }

  if (particlesNode.listChildren().length === 0) return;

  return particlesNode;
}
