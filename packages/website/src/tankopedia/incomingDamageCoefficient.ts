import { ShellType, type ShellDefinition } from "@blitzkit/protos";
import type { CharacteristicScript } from "../types/characteristics";
import type { DuelSide } from "../types/duelSide";
import { isLargeHighExplosive } from "./isLargeHighExplosive";

export enum IncomingShellKind {
  NonHighExplosive,
  HighExplosive,
  LargeHighExplosive,
}

export function incomingShellKind(shell: ShellDefinition) {
  if (isLargeHighExplosive(shell)) return IncomingShellKind.LargeHighExplosive;

  if (shell.type === ShellType.SHELL_TYPE_HE) {
    return IncomingShellKind.HighExplosive;
  }

  return IncomingShellKind.NonHighExplosive;
}

// What a side's loadout multiplies the damage it takes from a shell by
export function incomingDamageCoefficient(
  script: CharacteristicScript,
  side: DuelSide,
  kind: IncomingShellKind,
) {
  let c = 1;

  script(side, "ArmorMover", (effect) => {
    c *= 1 - effect.bonusValues!.damageReductionPercent / 100;
  });

  script(side, "ShieldKit", (effect) => {
    if (kind !== IncomingShellKind.NonHighExplosive) return;

    c *= 1 - effect.shieldCoef;
  });

  script(side, "AntiHighExplosive", (effect) => {
    if (kind === IncomingShellKind.NonHighExplosive) return;

    c *= effect.bonusValues!.factor;
  });

  // Only the enhanced version of improved modules has this factor
  script(side, "ImprovedBattleCompartment", (effect) => {
    if (kind !== IncomingShellKind.LargeHighExplosive) return;

    c *= effect.largeCaliberHighExplosiveDamageFactor ?? 1;
  });

  return c;
}
