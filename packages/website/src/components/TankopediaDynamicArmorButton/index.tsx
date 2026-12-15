import { alias } from "@blitzkit/core";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { useConsumable } from "../../hooks/useConsumable";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useTankCompatibility } from "../../hooks/useTankCompatibility";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Tankopedia } from "../../stores/tankopedia";
import type { ButtonProps } from "../Button";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { Tooltip } from "../Tooltip";

const consumables = await api.consumables();

const DYNAMIC_ARMOR = 73;

const dynamicArmor = consumables.consumables[DYNAMIC_ARMOR];

interface TankopediaDynamicArmorButtonProps {
  parentListChild?: ButtonProps["parentListChild"];
}

export function TankopediaDynamicArmorButton({
  parentListChild,
}: TankopediaDynamicArmorButtonProps) {
  const unwrap = useUnwrapper();
  const protagonist = useDuelModules("protagonist");
  const isCompatible = useTankCompatibility(protagonist.tank, protagonist.gun);
  const isActive = useConsumable("protagonist", DYNAMIC_ARMOR);

  const name = unwrap(dynamicArmor.name!);

  const handleClick = useCallback(() => {
    Tankopedia.mutate((draft) => {
      const list = draft.protagonist.consumables;
      const index = list.indexOf(DYNAMIC_ARMOR);

      draft.shot = undefined;

      if (index !== -1) {
        list.splice(index, 1);
        return;
      }

      // A full loadout gives up its last slot rather than refusing the toggle
      if (list.length === protagonist.tank.max_consumables) {
        list[protagonist.tank.max_consumables - 1] = DYNAMIC_ARMOR;
      } else {
        list.push(DYNAMIC_ARMOR);
      }
    });
  }, [protagonist.tank.max_consumables]);

  if (!isCompatible(dynamicArmor.include, dynamicArmor.exclude)) return null;

  return (
    <Tooltip tooltip={name} side="left">
      <IconButton
        parentListChild={parentListChild}
        color={isActive ? undefined : "gray"}
        variant={isActive ? "solid" : "soft"}
        highContrast={isActive}
        size="major"
        onClick={handleClick}
      >
        <LazyImage
          alt={name}
          src={alias("api", `icons/consumables/${DYNAMIC_ARMOR}.webp`)}
        />
      </IconButton>
    </Tooltip>
  );
}
