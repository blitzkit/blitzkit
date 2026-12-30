import { alias } from "@blitzkit/core";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { useConsumable } from "../../hooks/useConsumable";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useTankCompatibility } from "../../hooks/useTankCompatibility";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Tankopedia } from "../../stores/tankopedia";
import type { DuelSide } from "../../types/duelSide";
import type { ButtonProps } from "../Button";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { Tooltip } from "../Tooltip";

const consumables = await api.consumables();

interface TankopediaConsumableButtonProps {
  side: DuelSide;
  id: number;
  parentListChild?: ButtonProps["parentListChild"];
  className?: string;
}

export function TankopediaConsumableButton({
  side,
  id,
  parentListChild,
  className,
}: TankopediaConsumableButtonProps) {
  const unwrap = useUnwrapper();
  const { tank, gun } = useDuelModules(side);
  const isCompatible = useTankCompatibility(tank, gun);
  const isActive = useConsumable(side, id);

  const consumable = consumables.consumables[id];
  const name = unwrap(consumable.name!);

  const handleClick = useCallback(() => {
    Tankopedia.mutate((draft) => {
      const list = draft.members[side].consumables;
      const index = list.indexOf(id);

      draft.shot = undefined;

      if (index !== -1) {
        list.splice(index, 1);
        return;
      }

      // A full loadout gives up its last slot rather than refusing the toggle
      if (list.length === tank.max_consumables) {
        list[tank.max_consumables - 1] = id;
      } else {
        list.push(id);
      }
    });
  }, [side, id, tank.max_consumables]);

  if (!isCompatible(consumable.include, consumable.exclude)) return null;

  return (
    <Tooltip tooltip={name} side="left">
      <IconButton
        className={className}
        parentListChild={parentListChild}
        color={isActive ? undefined : "gray"}
        variant={isActive ? "solid" : "soft"}
        highContrast={isActive}
        size="major"
        onClick={handleClick}
      >
        <LazyImage
          alt={name}
          src={alias("api", `icons/consumables/${id}.webp`)}
        />
      </IconButton>
    </Tooltip>
  );
}
