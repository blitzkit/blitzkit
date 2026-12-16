import { useEffect, useMemo } from "react";
import {
  Mesh,
  MeshStandardMaterial,
  SkinnedMesh,
  type Material,
  type Matrix4,
  type Object3D,
} from "three";
import { SkeletonUtils } from "three-stdlib";
import type { BatchItem } from "../components/Batch";
import { prepareMaterial } from "../core/blitzkit/jsxTree";
import { nameOf } from "../core/blitzkit/skinTree";
import { tankStateEntityId } from "../core/blitzkit/tankStates";
import { flattenNodes } from "../core/three/flattenNodes";
import type { Skin } from "./useSkin";

interface BatchGroup {
  material: MeshStandardMaterial;
  items: BatchItem[];
}

interface SkinPart {
  part: Object3D;
  matrix: Matrix4;
}

interface StateEntity {
  entity: Object3D;
  matrix: Matrix4;
}

// exported with what runs as the tank changes state
function isTankStateEntity(object: Object3D) {
  return (
    object.userData.states !== undefined &&
    tankStateEntityId(nameOf(object)) !== undefined
  );
}

/**
 * Model nodes grouped into one batch per material. Skins are layered in order,
 * so an attachment's states win over the camouflage's. Their parts aren't
 * batched so their bones can animate, and neither are the tank's state
 * entities, which are copied so each section can run its own.
 */
export function useBatchGroups(nodes: Object3D[], skins: Skin[]) {
  const batchGroups = useMemo(() => {
    const skinMaterials = new Map<string, Material>();
    const states: Record<string, string | null> = {};

    for (const skin of skins) {
      for (const [name, material] of skin.materials) {
        skinMaterials.set(name, material);
      }

      Object.assign(states, skin.scene.userData.states);
    }

    function stateChildren(object: Object3D) {
      const children = object.children.filter(
        (child) => !isTankStateEntity(child),
      );

      if (object.userData.state === undefined) return children;

      const name = nameOf(object);
      const state = name in states ? states[name] : object.userData.state;

      return children.filter((child) => nameOf(child) === state);
    }

    const groups = new Map<Material, BatchGroup>();
    const parts: SkinPart[] = [];
    const stateEntities: StateEntity[] = [];
    const stateMaterials: MeshStandardMaterial[] = [];

    function copyStateEntity(entity: Object3D) {
      const copy = SkeletonUtils.clone(entity);

      copy.traverse((object) => {
        if (!(object instanceof Mesh)) return;

        const source =
          skinMaterials.get((object.material as Material).name) ??
          object.material;

        // the batches skip other materials, so these do too
        if (!(source instanceof MeshStandardMaterial)) {
          object.visible = false;
          return;
        }

        const material = source.clone();

        prepareMaterial(material);
        stateMaterials.push(material);
        object.material = material;
        object.castShadow = true;
        object.receiveShadow = true;
        // bounds are from the bind pose
        if (object instanceof SkinnedMesh) object.frustumCulled = false;
      });

      return copy;
    }

    for (const { object, matrix } of flattenNodes(nodes, stateChildren)) {
      for (const child of object.children) {
        if (isTankStateEntity(child)) {
          stateEntities.push({ entity: copyStateEntity(child), matrix });
        }
      }

      for (const skin of skins) {
        for (const part of skin.parts.get(object.name) ?? []) {
          parts.push({ part, matrix });
        }
      }

      if (!(object instanceof Mesh)) continue;

      const source =
        skinMaterials.get((object.material as Material).name) ??
        object.material;

      if (!(source instanceof MeshStandardMaterial)) continue;

      let group = groups.get(source);

      if (!group) {
        const material = source.clone();

        prepareMaterial(material);
        group = { material, items: [] };
        groups.set(source, group);
      }

      group.items.push({ mesh: object, matrix });
    }

    const materials = [
      ...[...groups.values()].map(({ material }) => material),
      ...stateMaterials,
    ];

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

    return {
      groups: [...groups.values()],
      parts,
      stateEntities,
      stateMaterials,
      materials,
    };
  }, [nodes, skins]);

  useEffect(
    () => () => {
      for (const { material } of batchGroups.groups) material.dispose();
      for (const material of batchGroups.stateMaterials) material.dispose();
    },
    [batchGroups],
  );

  return batchGroups;
}
