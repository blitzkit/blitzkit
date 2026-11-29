import type { ObjectMap } from "@react-three/fiber";
import { useEffect, type ComponentProps } from "react";
import {
  BatchedMesh,
  Group,
  Material,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
} from "three";
import { prepareMaterial } from "../core/blitzkit/jsxTree";
import { nameOf } from "../core/blitzkit/skinTree";
import type { Skin } from "./useSkin";

interface BatchedProps extends ComponentProps<"group"> {
  slicer: (node: Object3D) => boolean;
  mutator?: (mesh: Mesh) => void;
  onMaterials?: (materials: MeshStandardMaterial[]) => (() => void) | void;
}

/**
 * skins are layered in order, so an attachment's states win over the
 * camouflage's; their parts render as they are so their bones can animate
 */
export function useBatched(
  map: ObjectMap,
  shadows = false,
  skins: Skin[] = []
) {
  return function Batched({
    slicer,
    mutator,
    onMaterials,
    ...props
  }: BatchedProps) {
    const skinMaterials = new Map<string, Material>();
    const states: Record<string, string | null> = {};

    for (const skin of skins) {
      for (const [name, material] of skin.materials) {
        skinMaterials.set(name, material);
      }

      Object.assign(states, skin.scene.userData.states);
    }

    const groups = new Map<
      MeshStandardMaterial,
      { clonedMaterial: MeshStandardMaterial; meshes: Mesh[] }
    >();
    const parts: { target: Object3D; part: Object3D }[] = [];

    function walk(object: Object3D) {
      for (const skin of skins) {
        for (const part of skin.parts.get(object.name) ?? []) {
          parts.push({ target: object, part });
        }
      }

      if (object instanceof Mesh) {
        const originalMaterial =
          skinMaterials.get((object.material as Material).name) ??
          object.material;

        if (originalMaterial instanceof MeshStandardMaterial) {
          let group = groups.get(originalMaterial);

          if (!group) {
            const clonedMaterial = originalMaterial.clone();

            prepareMaterial(clonedMaterial);
            group = { clonedMaterial, meshes: [] };
            groups.set(originalMaterial, group);
          }

          group.meshes.push(object);
        }
      }

      let children = object.children;

      if (object.userData.state !== undefined) {
        const name = nameOf(object);
        const state = name in states ? states[name] : object.userData.state;

        children = children.filter((child) => nameOf(child) === state);
      }

      for (const child of children) walk(child);
    }

    for (const node of Object.values(map.nodes)) {
      if (slicer(node)) walk(node);
    }

    const wrapper = new Group();

    for (const { clonedMaterial: material, meshes } of groups.values()) {
      let vertices = 0;
      let indices = 0;

      for (const mesh of meshes) {
        vertices += mesh.geometry.attributes.position.count;
        indices += mesh.geometry.index!.count;
      }

      const batched = new BatchedMesh(
        meshes.length,
        vertices,
        indices,
        material
      );

      for (const mesh of meshes) {
        const geometryId = batched.addGeometry(mesh.geometry);
        const instanceId = batched.addInstance(geometryId);

        mesh.updateWorldMatrix(true, false);
        batched.setMatrixAt(instanceId, mesh.matrixWorld);

        if (shadows) {
          batched.castShadow = true;
          batched.receiveShadow = true;
        }

        mutator?.(mesh);
      }

      wrapper.add(batched);
    }

    const materials = [...groups.values()].map(
      ({ clonedMaterial }) => clonedMaterial
    );

    for (const { part } of parts) {
      part.traverse((object) => {
        if (
          object instanceof Mesh &&
          object.material instanceof MeshStandardMaterial
        ) {
          materials.push(object.material);
        }
      });
    }

    useEffect(() => onMaterials?.(materials));

    return (
      <group {...props}>
        <primitive object={wrapper} />
        {parts.map(({ target, part }) => {
          target.updateWorldMatrix(true, false);

          return (
            <group
              key={part.uuid}
              matrix={target.matrixWorld}
              matrixAutoUpdate={false}
            >
              <primitive object={part} />
            </group>
          );
        })}
      </group>
    );
  };
}
