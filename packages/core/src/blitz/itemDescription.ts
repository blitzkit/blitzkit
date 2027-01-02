import { I18nString, type ItemDescription, TankClass } from "@blitzkit/protos";
import { isEqual, round } from "lodash-es";
import { fillDescription } from "../blitzkit/fillDescription";
import { DISPLAY_PARAMS_WITHOUT_PERCENT } from "../config/descriptions";
import type { BlitzEffectScript } from "../types/blitzEffectScript";
import type {
  DisplayParams,
  DisplayParamsClasses,
} from "../types/displayParams";

export interface DescribedItem {
  description?: string;
  script?: BlitzEffectScript;
  display_params?: DisplayParams;
}

interface DescriptionParams {
  values: Map<string, number | DisplayParamsClasses>;
  isDisplay: boolean;
}

// Like the client, falls back to the bonuses of the script only when there are
// no display params. Descriptions with bonuses write out their sign and unit
function parseDisplayParams({ script, display_params }: DescribedItem) {
  const values = new Map<string, number | DisplayParamsClasses>();
  const isDisplay = typeof display_params === "object";
  const source = isDisplay ? display_params : script?.bonusValues;

  if (typeof source !== "object") {
    return { values, isDisplay } satisfies DescriptionParams;
  }

  for (const [name, amount] of Object.entries(source)) {
    if (typeof amount === "number") {
      values.set(name, amount);
      continue;
    }

    if (typeof amount !== "object" || amount === null || !("Light" in amount)) {
      continue;
    }

    values.set(name, amount as DisplayParamsClasses);
  }

  return { values, isDisplay } satisfies DescriptionParams;
}

function fillItemDescription(
  { locales: templates }: I18nString,
  { values, isDisplay }: DescriptionParams,
  tankClass: keyof DisplayParamsClasses,
) {
  const filled = I18nString.create();

  for (const [locale, template] of Object.entries(templates)) {
    const text = fillDescription(template, (name, _, unit) => {
      if (!values.has(name)) return null;

      const amount = values.get(name)!;
      const value = typeof amount === "number" ? amount : amount[tankClass];
      const rounded = round(value, 1);

      // The legacy stereoscope has display params but writes out its own unit
      if (
        !isDisplay ||
        unit !== "" ||
        DISPLAY_PARAMS_WITHOUT_PERCENT.has(name)
      ) {
        return `${rounded}`;
      }

      return `${rounded > 0 ? "+" : ""}${rounded}%`;
    });

    if (text === null) return;

    filled.locales[locale] = text;
  }

  return filled;
}

// Takes the translated description of the item. Undefined if a number is missing
// from the game files
export function resolveItemDescription(
  item: DescribedItem,
  template: I18nString,
) {
  const params = parseDisplayParams(item);
  const light = fillItemDescription(template, params, "Light");
  const medium = fillItemDescription(template, params, "Medium");
  const heavy = fillItemDescription(template, params, "Heavy");
  const tankDestroyer = fillItemDescription(template, params, "AT_SPG");

  if (
    light === undefined ||
    medium === undefined ||
    heavy === undefined ||
    tankDestroyer === undefined
  ) {
    return;
  }

  if ([medium, heavy, tankDestroyer].every((text) => isEqual(text, light))) {
    return {
      text: { $case: "common", value: light },
    } satisfies ItemDescription;
  }

  return {
    text: {
      $case: "classes",
      value: {
        values: {
          [TankClass.TANK_CLASS_LIGHT]: light,
          [TankClass.TANK_CLASS_MEDIUM]: medium,
          [TankClass.TANK_CLASS_HEAVY]: heavy,
          [TankClass.TANK_CLASS_TANK_DESTROYER]: tankDestroyer,
        },
      },
    },
  } satisfies ItemDescription;
}
