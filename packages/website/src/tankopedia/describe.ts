import type { DisplayParam, SkillConstants, TankClass } from "@blitzkit/protos";
import { round } from "lodash-es";
import { DESCRIPTION_DURATIONS } from "../config/descriptions";

const HIGHLIGHT = /%\(highlight_(?:start|end)\)/g;
const PLACEHOLDER = /([+-]?)%\((\w+)\)(\s*(?:%(?!\()|°))?/g;

// Null if the client computes one of the numbers by itself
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

const PER_LEVEL = /PerLevel$/;

function skillNumber(name: string, { values }: SkillConstants, level: number) {
  if (name === "level") return level;

  return PER_LEVEL.test(name) ? values[name] * level : values[name];
}

export function describeSkill(
  text: string,
  constants: SkillConstants,
  level: number,
) {
  return fill(text, (name, _, unit) => {
    if (name !== "level" && !(name in constants.values)) return null;

    const value = skillNumber(name, constants, level);
    const isFraction = unit !== "" && name !== "level";

    return `${round(isFraction ? 100 * value : value, 2)}`;
  });
}

// The percentage a level is worth, which is the number in the text that grows
export function skillEffect(
  text: string,
  constants: SkillConstants,
  level: number,
) {
  const names = [...text.matchAll(PLACEHOLDER)].map(([, , name]) => name);
  const name = names.find((name) => PER_LEVEL.test(name));

  if (name === undefined) return level;

  return round(100 * skillNumber(name, constants, level), 2);
}
