import { useEffect, useMemo } from "react";
import {
  Mesh,
  MeshStandardMaterial,
  Object3D,
  SkinnedMesh,
  type Group,
} from "three";
import { SkeletonUtils, type GLTF } from "three-stdlib";
import { isAnimated } from "../core/three/isAnimated";
import { playAnimations } from "../core/three/playAnimations";
import { getParticleSources } from "../three/particles/loader";
import { createParticleSystem } from "../three/particles/system";
import { useModel } from "./useModel";
import { preparePart, type Skin } from "./useSkin";

/**
 * What moves on the tank itself, laid out like a camouflage. It's a copy since
 * rendering moves the parts out of the scene, and the armor views need the
 * model whole.
 */
function createStockSkin(gltf: GLTF) {
  const { scene: model, animations } = gltf;
  const sources = getParticleSources(gltf);

  if (animations.length === 0 && sources.length === 0) return;

  const scene = SkeletonUtils.clone(model) as Group;
  const parts = new Map<string, Object3D[]>();
  const tankMaterials = new Map<Mesh, MeshStandardMaterial>();
  const emitters = sources.map(({ node, effect }) => {
    const emitter = new Object3D();

    scene.getObjectByName(node.name)!.add(emitter);

    return { node: emitter, effect };
  });
  const emitterNodes = new Set(emitters.map(({ node }) => node));

  function collect(object: Object3D) {
    if (isAnimated(object)) {
      parts.set(object.name, [...object.children]);

      return;
    }

    const effects = object.children.filter((child) => emitterNodes.has(child));

    if (effects.length > 0) parts.set(object.name, effects);

    for (const child of object.children) collect(child);
  }

  collect(scene);

  for (const part of [...parts.values()].flat()) {
    preparePart(part);
    part.traverse((object) => {
      if (
        object instanceof Mesh &&
        object.material instanceof MeshStandardMaterial
      ) {
        tankMaterials.set(object, object.material);
      }
    });
  }

  return {
    scene,
    materials: new Map(),
    parts,
    tankMaterials,
    mixer: playAnimations(scene, animations),
    particles: createParticleSystem(emitters),
  } satisfies Skin;
}

export function useStockSkin(id: number) {
  const gltf = useModel(id);
  const skin = useMemo(() => createStockSkin(gltf), [gltf]);

  useEffect(() => {
    if (skin === undefined) return;

    return () => {
      skin.particles.dispose();

      for (const part of [...skin.parts.values()].flat()) {
        part.traverse((object) => {
          if (object instanceof SkinnedMesh) object.skeleton.dispose();
        });
      }
    };
  }, [skin]);

  return skin;
}
