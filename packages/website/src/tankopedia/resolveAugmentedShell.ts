import type { ShellDefinition } from "@blitzkit/protos";
import { sum } from "lodash-es";
import { augmentAttributes, augmentValues, shellSlot } from "./augments";
import { resolveTankModules } from "./resolveTankModules";
import type { TankState } from "./tankState";

// The selected shell with what the installed augments add to it
export function resolveAugmentedShell(state: TankState) {
  const { tank, gun, shell } = resolveTankModules(state);
  const attributes = augmentAttributes(tank, state);
  const slot = shellSlot(gun, shell);

  function bonus(name: string) {
    return sum(augmentValues(attributes, `${name}_SLOT_${slot}`));
  }

  const { near, far } = shell.penetration!;

  return {
    ...shell,

    armor_damage: shell.armor_damage + bonus("SHELL_DAMAGE"),
    velocity: shell.velocity + bonus("SHELL_SPEED"),
    penetration: {
      near: near + bonus("SHELL_PIERCING_POWER_100"),
      far: far + bonus("SHELL_PIERCING_POWER_500"),
    },
  } satisfies ShellDefinition;
}
