import type { DisplayParam, SkillConstants, TankClass } from "@blitzkit/protos";
import { round } from "lodash-es";
import { DESCRIPTION_DURATIONS } from "../config/descriptions";

const HIGHLIGHT = /%\(highlight_(?:start|end)\)/g;
const PLACEHOLDER = /([+-]?)%\((\w+)\)(\s*(?:%(?!\()|°))?/g;

const PER_LEVEL = /PerLevel$/;

// Null if a number is missing from the game files because the client computes it
function fill(
  text: string,
  render: (name: string, sign: string, unit: string) => string | null,
) {
  let isComplete = true;

  const filled = text
    .replaceAll(HIGHLIGHT, "")
    .replaceAll(PLACEHOLDER, (_, sign: string, name: string, unit = "") => {
      const rendered = render(name, sign, unit);

      if (rendered === null) {
        isComplete = false;

        return "";
      }

      return `${sign}${rendered}${unit}`;
    })
    .replaceAll("%%", "%")
    .replaceAll("\\n", "\n")
    .trim();

  return isComplete ? filled : null;
}

export function describeItem(
  text: string,
  params: Record<string, DisplayParam>,
  tankClass: TankClass,
) {
  return fill(text, (name, sign, unit) => {
    if (!(name in params)) return null;

    const amount = params[name].amount!;
    const value =
      amount.$case === "value" ? amount.value : amount.value.values[tankClass];
    const rounded = round(value, 2);

    if (sign !== "" || unit !== "" || DESCRIPTION_DURATIONS.has(name)) {
      return `${rounded}`;
    }

    return `${rounded > 0 ? "+" : ""}${rounded}%`;
  });
}

export function describeSkill(
  text: string,
  { values }: SkillConstants,
  level: number,
) {
  return fill(text, (name, _, unit) => {
    if (name === "level") return `${level}`;
    if (!(name in values)) return null;

    let value = values[name];

    if (PER_LEVEL.test(name)) value *= level;
    if (unit !== "") value *= 100;

    return `${round(value, 2)}`;
  });
}
