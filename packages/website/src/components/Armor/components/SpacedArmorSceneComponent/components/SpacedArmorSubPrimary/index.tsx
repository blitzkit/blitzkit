import { MeshBasicMaterial } from "three";
import type { ArmorPlate } from "../../../../../../hooks/useArmorPlates";
import { usePlateItems } from "../../../../../../hooks/usePlateItems";
import { Batch } from "../../../../../Batch";

interface SpacedArmorSubPrimaryProps {
  plates: ArmorPlate[];
}

const omitMaterial = new MeshBasicMaterial({
  colorWrite: false,
  depthWrite: true,
});

export function SpacedArmorSubPrimary({ plates }: SpacedArmorSubPrimaryProps) {
  const items = usePlateItems(plates);

  return <Batch items={items} material={omitMaterial} renderOrder={0} />;
}
