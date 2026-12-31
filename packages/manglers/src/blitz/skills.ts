import { TankmenAvatar } from "@blitzkit/core";
import { SkillDefinitions } from "@blitzkit/protos";
import { Mangler } from "../abstraction/mangler";

export class Skills extends Mangler {
  game = "wotb";
  version = 1;
  path = "definitions/skills.pb";

  async inputs() {
    const inputs = new Set<string>(["Data/XML/item_defs/tankmen/avatar.xml"]);

    return inputs;
  }

  async output() {
    const tankmenAvatar = await this.xml<{ root: TankmenAvatar }>(
      "Data/XML/item_defs/tankmen/avatar.xml",
    );

    const skillDefinitions = SkillDefinitions.create();

    for (const tankClass in tankmenAvatar.root.skillsByClasses) {
      const skills = tankmenAvatar.root.skillsByClasses[tankClass];

      skillDefinitions.classes[
        this.blitzTankClassToBlitzkit[tankClass as BlitzTankClass]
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
}
