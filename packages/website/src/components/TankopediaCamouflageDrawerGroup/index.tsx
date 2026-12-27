import type { ShopCamouflage, ShopCamouflageGroup } from "@blitzkit/core";
import { api } from "../../api/dynamic";
import { useCamouflageName } from "../../hooks/useCamouflageName";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { TankopediaCamouflageDrawerSwatch } from "../TankopediaCamouflageDrawerSwatch";
import { Text } from "../Text";
import styles from "./index.module.css";

const camouflageDefinitions = await api.camouflages();

interface TankopediaCamouflageDrawerGroupProps {
  shopGroup: ShopCamouflageGroup;
  worn?: ShopCamouflage;
  onSelect(item: ShopCamouflage): void;
}

export function TankopediaCamouflageDrawerGroup({
  shopGroup,
  worn,
  onSelect,
}: TankopediaCamouflageDrawerGroupProps) {
  const unwrap = useUnwrapper();
  const camouflageName = useCamouflageName();

  return (
    <div className={styles.group}>
      <Text weight="bold">
        {unwrap(camouflageDefinitions.groups[shopGroup.group].name)}
      </Text>

      <div className={styles.swatches}>
        {shopGroup.camouflages.map((item) => (
          <TankopediaCamouflageDrawerSwatch
            key={item.camouflage.id}
            item={item}
            name={camouflageName(item.camouflage)}
            selected={item === worn}
            onSelect={onSelect}
          />
        ))}
      </div>
    </div>
  );
}
