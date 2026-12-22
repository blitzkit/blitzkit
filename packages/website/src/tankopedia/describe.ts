import { fillDescription } from "@blitzkit/core";
import type {
  ItemDescription,
  SkillConstants,
  TankClass,
} from "@blitzkit/protos";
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
  { values }: SkillConstants,
  level: number,
) {
  return fillDescription(text, (name, _, unit) => {
    if (name === "level") return `${level}`;
    if (!(name in values)) return null;

    let value = values[name];

    if (PER_LEVEL.test(name)) value *= level;
    if (unit !== "") value *= 100;

    return `${round(value, 2)}`;
  });
}
