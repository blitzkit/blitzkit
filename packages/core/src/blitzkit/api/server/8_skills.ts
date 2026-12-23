import {
  BlitzSkillType,
  type BlitzTankClass,
  fillDescription,
  SKILL_EFFECT_PLACEHOLDER,
} from "@blitzkit/core";
import { I18nString, SkillDefinitions, SkillType } from "@blitzkit/protos";
import { round } from "lodash-es";
import { Cache } from "../cache";
import { ServerBlitzKitAPI7 } from "./7_provisions";

const PER_LEVEL = /PerLevel$/;

export abstract class ServerBlitzKitAPI8 extends ServerBlitzKitAPI7 {
  protected blitzSkillTypeToBlitzkit: Record<BlitzSkillType, SkillType> = {
    [BlitzSkillType.Continuous]: SkillType.SKILL_TYPE_CONTINUOUS,
    [BlitzSkillType.Trigger]: SkillType.SKILL_TYPE_TRIGGER,
  };

  // Undefined if a number is missing from the game files
  private fillSkillText(
    template: I18nString | undefined,
    constants: Map<string, number>,
  ) {
    if (template === undefined) return;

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

        if (!isLevel && !PER_LEVEL.test(name)) return `${round(value, 2)}`;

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

  private fillFixedSkillText(
    template: I18nString | undefined,
    constants: Map<string, number>,
  ) {
    const filled = this.fillSkillText(template, constants);

    if (filled?.perLevel !== undefined) {
      throw new Error("Only the effect of a skill can depend on its level");
    }

    return filled?.text;
  }

  @Cache()
  async skills() {
    const skillDefinitions = SkillDefinitions.create();

    for (const tankClass in this.tankmenAvatar!.root.skillsByClasses) {
      const skills = this.tankmenAvatar!.root.skillsByClasses[tankClass];

      skillDefinitions.classes[
        this.blitzTankClassToBlitzkit[tankClass as BlitzTankClass]
      ] = { skills: skills.split(" ") };
    }

    for (const name in this.tankmenAvatar!.root.skills) {
      const skill = this.tankmenAvatar!.root.skills[name];
      const constants = new Map<string, number>();

      for (const key in skill) {
        const value = skill[key as keyof typeof skill];

        if (typeof value === "number") constants.set(key, value);
      }

      const effect = this.fillSkillText(
        this.getString(skill.effectDescription),
        constants,
      );
      const features = this.fillFixedSkillText(
        this.getString(skill.featuresDescription),
        constants,
      );
      const tip = this.fillFixedSkillText(
        this.getString(skill.tipDescription),
        constants,
      );

      skillDefinitions.skills[name] = {
        name: this.getString(skill.userString),
        effect: effect?.text,
        features,
        tip,
        type: this.blitzSkillTypeToBlitzkit[skill.type],
        effect_per_level: effect?.perLevel,
      };
    }

    return skillDefinitions;
  }
}
