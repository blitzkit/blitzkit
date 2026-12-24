import { sortBy } from "lodash-es";
import { useMemo } from "react";
import { Mesh } from "three";
import type { BatchItem } from "../components/Batch";
import { flattenNodes } from "../core/three/flattenNodes";
import type { ArmorPlate } from "./useArmorPlates";

// batch items for armor plates, each carrying its plate's thickness
export function usePlateItems(plates: ArmorPlate[]) {
  return useMemo(() => {
    const thicknesses = new Map(
      plates.map(({ node, thickness }) => [node, thickness]),
    );

    const items = flattenNodes(plates.map(({ node }) => node)).flatMap(
      ({ object, matrix, root }) =>
        object instanceof Mesh
          ? [
              {
                mesh: object,
                matrix,
                thickness: thicknesses.get(root)!,
              } satisfies BatchItem,
            ]
          : [],
    );

    // a batch wants what its first mesh has from every other one, and only
    // animated ones have bones
    return sortBy(items, ({ mesh }) => mesh.geometry.hasAttribute("skinIndex"));
  }, [plates]);
}
