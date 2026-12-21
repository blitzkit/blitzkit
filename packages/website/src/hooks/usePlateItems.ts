import { useMemo } from "react";
import { Mesh } from "three";
import type { BatchItem } from "../components/Batch";
import { flattenNodes } from "../core/three/flattenNodes";
import type { ArmorPlate } from "./useArmorPlates";

// batch items for armor plates, each carrying its plate's thickness
export function usePlateItems(plates: ArmorPlate[]) {
  const plateItems = useMemo(() => {
    const thicknesses = new Map(
      plates.map(({ node, thickness }) => [node, thickness]),
    );

    return flattenNodes(plates.map(({ node }) => node)).flatMap(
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
  }, [plates]);

  return plateItems;
}
