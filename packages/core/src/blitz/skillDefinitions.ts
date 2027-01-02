import { I18nString, SkillDefinitions } from "@blitzkit/protos";
import { round } from "lodash-es";
import { fillDescription } from "../blitzkit/fillDescription";
import { BLITZ_SKILL_TYPE_TO_BLITZKIT } from "../config/blitzSkillTypeToBlitzkit";
import { BLITZ_TANK_CLASS_TO_BLITZKIT } from "../config/blitzTankClassToBlitzkit";
import { SKILL_EFFECT_PLACEHOLDER } from "../config/skills";
import type { TankmenAvatar } from "../types/tankmenAvatar";
import type { BlitzTankClass } from "./classes";

const PER_LEVEL = /PerLevel$/;

export function createSkillDefinitions(
  avatar: TankmenAvatar,
  getString: (name: string) => I18nString,
) {
  const definitions = SkillDefinitions.create();

  for (const [tankClass, skills] of Object.entries(avatar.skillsByClasses)) {
    if (!(tankClass in BLITZ_TANK_CLASS_TO_BLITZKIT)) {
      throw new Error(`Unknown tank class ${tankClass}`);
    }

    const id = BLITZ_TANK_CLASS_TO_BLITZKIT[tankClass as BlitzTankClass];
    definitions.classes[id] = { skills: skills.split(" ") };
  }

  for (const [key, skill] of Object.entries(avatar.skills)) {
    if (!(skill.type in BLITZ_SKILL_TYPE_TO_BLITZKIT)) {
      throw new Error(`Unknown type ${skill.type} of skill ${key}`);
    }

    const constants = new Map<string, number>();

    for (const [name, value] of Object.entries(skill)) {
      if (typeof value === "number") constants.set(name, value);
    }

    const name = getString(skill.userString);
    const effect = fillSkillText(getString(skill.effectDescription), constants);
    let features: I18nString | undefined;
    let tip: I18nString | undefined;

    if (skill.featuresDescription !== undefined) {
      features = fillFixedSkillText(
        getString(skill.featuresDescription),
        constants,
      );
    }

    if (skill.tipDescription !== undefined) {
      tip = fillFixedSkillText(getString(skill.tipDescription), constants);
    }

    definitions.skills[key] = {
      name,
      effect: effect?.text,
      features,
      tip,
      type: BLITZ_SKILL_TYPE_TO_BLITZKIT[skill.type],
      effect_per_level: effect?.perLevel,
    };
  }

  return definitions;
}

// Undefined if a number is missing from the game files
function fillSkillText(template: I18nString, constants: Map<string, number>) {
  const text = I18nString.create();
  let perLevel: number | undefined;

  for (const [locale, string] of Object.entries(template.locales)) {
    const filled = fillDescription(string, (name, _, unit) => {
      const isLevel = name === "level";

      if (!isLevel && !constants.has(name)) return null;

      let value = 1;

      if (!isLevel) {
        value = constants.get(name)!;

        if (unit !== "") value *= 100;
      }

      if (!isLevel && !PER_LEVEL.test(name)) return `${round(value, 1)}`;

      if (perLevel !== undefined && perLevel !== value) {
        throw new Error(`Several numbers per level in "${string}"`);
      }

      perLevel = value;

      return SKILL_EFFECT_PLACEHOLDER;
    });

    if (filled === null) return;

    text.locales[locale] = filled;
  }

  return { text, perLevel };
}

function fillFixedSkillText(
  template: I18nString,
  constants: Map<string, number>,
) {
  const filled = fillSkillText(template, constants);

  if (filled?.perLevel !== undefined) {
    throw new Error("Only the effect of a skill can depend on its level");
  }

  return filled?.text;
}
