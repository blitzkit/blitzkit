import { gameLiterals } from "@blitzkit/i18n";
import type { ItemDescription, TankClass } from "@blitzkit/protos";
import { round } from "lodash-es";

export function resolveItemDescription(
  { text }: ItemDescription,
  tankClass: TankClass,
) {
  switch (text!.$case) {
    case "common":
      return text!.value;

    case "classes":
      return text!.value.values[tankClass];
  }
}

export function describeSkillEffect(
  text: string,
  effectPerLevel: number,
  level: number,
) {
  const value = round(effectPerLevel * level, 1);

  return gameLiterals(text, { value });
}
