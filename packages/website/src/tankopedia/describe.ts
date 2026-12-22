import { fillDescription } from "@blitzkit/core";
import type { ItemDescription, Skill, TankClass } from "@blitzkit/protos";
import { round } from "lodash-es";

const PER_LEVEL = /PerLevel$/;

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

export function describeSkill(
  text: string,
  { constants }: Skill,
  level: number,
) {
  return fillDescription(text, (name, _, unit) => {
    if (name === "level") return `${level}`;
    if (!(name in constants)) return null;

    let value = constants[name];

    if (PER_LEVEL.test(name)) value *= level;
    if (unit !== "") value *= 100;

    return `${round(value, 2)}`;
  });
}
