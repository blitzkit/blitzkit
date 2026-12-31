import { BlitzTankClass, TankmenAvatar } from "@blitzkit/core";
import { SkillDefinitions } from "@blitzkit/protos";
import { Mangler } from "../abstraction/mangler";
import { blitzTankClassToBlitzkit } from "../constants/blitzTankClassToBlitzkit";

export class Skills extends Mangler {
  game = "wotb";
  version = 1;

  async inputs() {
    const inputs = new Set<string>(["Data/XML/item_defs/tankmen/avatar.xml"]);

    return inputs;
  }

  async path() {
    return "definitions/skills.pb";
  }

  async output() {
    const tankmenAvatar = await this.xml<{ root: TankmenAvatar }>(
      "Data/XML/item_defs/tankmen/avatar.xml",
    );

    const skillDefinitions = SkillDefinitions.create();

    for (const tankClass in tankmenAvatar.root.skillsByClasses) {
      const skills = tankmenAvatar.root.skillsByClasses[tankClass];

      skillDefinitions.classes[
        blitzTankClassToBlitzkit[tankClass as BlitzTankClass]
      ] = { skills: skills.split(" ") };
    }

    for (const name in tankmenAvatar.root.skills) {
      const skill = tankmenAvatar.root.skills[name];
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

    return SkillDefinitions.encode(skillDefinitions).finish();
  }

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
}
