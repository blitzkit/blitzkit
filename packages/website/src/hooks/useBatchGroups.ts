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
import { isAnimated } from "../core/three/isAnimated";
import { stateChildren, type SwitchStates } from "../core/three/stateChildren";
import type { Skin } from "./useSkin";

interface BatchGroup {
  material: MeshStandardMaterial;
  items: BatchItem[];
}

interface SkinPart {
  part: Object3D;
  matrix: Matrix4;
}

/**
 * Model nodes grouped into one batch per material. Skins are layered in order,
 * so an attachment's states win over the camouflage's. Parts and whatever else
 * animates aren't batched so their bones can move.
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
    const partMaterials = new Map<MeshStandardMaterial, MeshStandardMaterial>();
    const shownChildren = stateChildren(states);
    const flat = flattenNodes(nodes, (object) =>
      isAnimated(object) ? [] : shownChildren(object),
    );

    for (const { object, matrix } of flat) {
      for (const skin of skins) {
        for (const part of skin.parts.get(object.name) ?? []) {
          parts.push({ part, matrix });
          part.traverse((object) => {
            if (!(object instanceof Mesh)) return;

            if (skin.tankMaterials?.has(object) !== true) return;

            const own = skin.tankMaterials.get(object)!;
            const source = skinMaterials.get(own.name) ?? own;

            if (!(source instanceof MeshStandardMaterial)) return;

            if (!partMaterials.has(source)) {
              const material = source.clone();

              prepareMaterial(material);
              partMaterials.set(source, material);
            }

            object.material = partMaterials.get(source)!;
          });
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

    return {
      groups: [...groups.values()],
      parts,
      partMaterials: [...partMaterials.values()],
      materials,
    };
  }, [nodes, skins]);

  useEffect(
    () => () => {
      for (const { material } of batchGroups.groups) material.dispose();
      for (const material of batchGroups.partMaterials) material.dispose();
    },
    [batchGroups],
  );

  return batchGroups;
}
