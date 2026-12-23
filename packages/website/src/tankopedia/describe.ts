import { SKILL_EFFECT_PLACEHOLDER } from "@blitzkit/core";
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
  const value = round(effectPerLevel * level, 2);

  return text.replaceAll(SKILL_EFFECT_PLACEHOLDER, `${value}`);
}
