import { alias } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import {
  ArmorStateType,
  ComparisonOperator,
  type HealthActivateCondition,
} from "@blitzkit/protos";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { useConsumable } from "../../hooks/useConsumable";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useStrings } from "../../hooks/useStrings";
import { useTankCompatibility } from "../../hooks/useTankCompatibility";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Tankopedia } from "../../stores/tankopedia";
import { isHealthConditionMet } from "../../tankopedia/armorStates";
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
  const protagonist = useDuelModules("protagonist");
  const isCompatible = useTankCompatibility(protagonist.tank, protagonist.gun);

  if (isCompatible(dynamicArmor.include, dynamicArmor.exclude)) {
    return <ConsumableToggle parentListChild={parentListChild} />;
  }

  const healthState = protagonist.tank.armor_states.find(
    (state) =>
      state.type === ArmorStateType.ARMOR_STATE_TYPE_HEALTH &&
      !state.is_default,
  );

  if (healthState === undefined) return null;

  return (
    <HealthToggle
      condition={healthState.health_condition!}
      parentListChild={parentListChild}
    />
  );
}

function ConsumableToggle({
  parentListChild,
}: TankopediaDynamicArmorButtonProps) {
  const unwrap = useUnwrapper();
  const protagonist = useDuelModules("protagonist");
  const isActive = useConsumable("protagonist", DYNAMIC_ARMOR);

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

  return (
    <DynamicArmorToggle
      name={unwrap(dynamicArmor.name!)}
      isActive={isActive}
      onClick={handleClick}
      parentListChild={parentListChild}
    />
  );
}

// halfway into the range the condition holds in
function healthMeeting(condition: HealthActivateCondition) {
  switch (condition.operator) {
    case ComparisonOperator.COMPARISON_OPERATOR_MORE:
      return (100 + condition.percent) / 2;

    case ComparisonOperator.COMPARISON_OPERATOR_LESS:
      return condition.percent / 2;
  }
}

interface HealthToggleProps extends TankopediaDynamicArmorButtonProps {
  condition: HealthActivateCondition;
}

// health-type states follow the tank's health, which this moves across the
// state's condition
function HealthToggle({ condition, parentListChild }: HealthToggleProps) {
  const strings = useStrings();
  const health = Tankopedia.use((state) => state.protagonist.health);
  const isActive = isHealthConditionMet(condition, health);
  const label =
    condition.operator === ComparisonOperator.COMPARISON_OPERATOR_LESS
      ? strings.tanks.antagonist_control.dynamic_armor_below_health
      : strings.tanks.antagonist_control.dynamic_armor_above_health;

  const handleClick = useCallback(() => {
    Tankopedia.mutate((draft) => {
      draft.shot = undefined;
      draft.protagonist.health = isActive ? 100 : healthMeeting(condition);
    });
  }, [condition, isActive]);

  return (
    <DynamicArmorToggle
      name={literals(label, { percent: condition.percent })}
      isActive={isActive}
      onClick={handleClick}
      parentListChild={parentListChild}
    />
  );
}

interface DynamicArmorToggleProps extends TankopediaDynamicArmorButtonProps {
  name: string;
  isActive: boolean;
  onClick: () => void;
}

function DynamicArmorToggle({
  name,
  isActive,
  onClick,
  parentListChild,
}: DynamicArmorToggleProps) {
  return (
    <Tooltip tooltip={name} side="left">
      <IconButton
        parentListChild={parentListChild}
        color={isActive ? undefined : "gray"}
        variant={isActive ? "solid" : "soft"}
        highContrast={isActive}
        size="major"
        onClick={onClick}
      >
        <LazyImage
          alt={name}
          src={alias("api", `icons/consumables/${DYNAMIC_ARMOR}.webp`)}
        />
      </IconButton>
    </Tooltip>
  );
}
