import { useEffect, useMemo } from "react";
import {
  Mesh,
  MeshStandardMaterial,
  type Material,
  type Matrix4,
  type Object3D,
} from "three";
import type { BatchItem } from "../components/Batch";
import { prepareMaterial } from "../core/blitzkit/jsxTree";
import { flattenNodes } from "../core/three/flattenNodes";
import { stateChildren, type SwitchStates } from "../core/three/stateChildren";
import type { Skin } from "./useSkin";

interface ModelBatchItem extends BatchItem {
  // which of the nodes it came from
  root: Object3D;
}

export interface BatchGroup {
  // the loaded material that `material` is a clone of
  source: Material;
  material: MeshStandardMaterial;
  items: ModelBatchItem[];
}

export interface SkinPart {
  part: Object3D;
  matrix: Matrix4;
  root: Object3D;
}

/**
 * Model nodes grouped into one batch per material. Skins are layered in order,
 * so an attachment's states win over the camouflage's. Their parts aren't
 * batched so their bones can animate.
 */
export function useBatchGroups(nodes: Object3D[], skins: Skin[]) {
  const batchGroups = useMemo(() => {
    const skinMaterials = new Map<string, Material>();
    const states: SwitchStates = {};

    for (const skin of skins) {
      for (const [name, material] of skin.materials) {
        skinMaterials.set(name, material);
      }

      Object.assign(states, skin.scene.userData.states);
    }

    const groups = new Map<Material, BatchGroup>();
    const parts: SkinPart[] = [];
    const flat = flattenNodes(nodes, stateChildren(states));

    for (const { object, matrix, root } of flat) {
      for (const skin of skins) {
        for (const part of skin.parts.get(object.name) ?? []) {
          parts.push({ part, matrix, root });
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
        group = { source, material, items: [] };
        groups.set(source, group);
      }

      group.items.push({ mesh: object, matrix, root });
    }

    const materials = [...groups.values()].map(({ material }) => material);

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

    return { groups: [...groups.values()], parts, materials };
  }, [nodes, skins]);

  useEffect(
    () => () => {
      for (const { material } of batchGroups.groups) material.dispose();
    },
    [batchGroups],
  );

  return batchGroups;
}
