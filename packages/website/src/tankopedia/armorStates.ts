import {
  ArmorStateType,
  ComparisonOperator,
  type HealthActivateCondition,
  type TankDefinition,
} from "@blitzkit/protos";
import { api } from "../api/dynamic";

const scripts = await api.scripts();

export function isHealthConditionMet(
  condition: HealthActivateCondition,
  health: number,
) {
  switch (condition.operator) {
    case ComparisonOperator.COMPARISON_OPERATOR_MORE:
      return health > condition.percent;

    case ComparisonOperator.COMPARISON_OPERATOR_LESS:
      return health < condition.percent;
  }
}

// the ids of the armor states the game has on, with `health` in percent of
// the tank's maximum
export function enabledArmorStates(
  tank: TankDefinition,
  consumables: number[],
  health: number,
) {
  const enabled = new Set<number>();

  for (const state of tank.armor_states) {
    switch (state.type) {
      case ArmorStateType.ARMOR_STATE_TYPE_DEFAULT:
        if (state.enabled) enabled.add(state.id);

        break;

      case ArmorStateType.ARMOR_STATE_TYPE_HEALTH:
        if (isHealthConditionMet(state.health_condition!, health)) {
          enabled.add(state.id);
        }

        break;
    }
  }

  for (const id of consumables) {
    if (!(id in scripts.consumables)) continue;

    const script = scripts.consumables[id];

    if (script["#text"] !== "ArmorMover") continue;

    enabled.delete(script.deactivateStates!);
    enabled.add(script.activateStates!);
  }

  return enabled;
}

// how the collision model names a state's plates
export function armorStateName(id: number) {
  return `state_${id.toString().padStart(2, "0")}`;
}
