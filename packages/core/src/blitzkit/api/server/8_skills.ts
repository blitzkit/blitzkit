import { BlitzSkillType, type BlitzTankClass } from "@blitzkit/core";

import { SkillDefinitions, SkillType } from "@blitzkit/protos";
import { Cache } from "../cache";
import { ServerBlitzKitAPI7 } from "./7_provisions";

export abstract class ServerBlitzKitAPI8 extends ServerBlitzKitAPI7 {
  protected blitzSkillTypeToBlitzkit: Record<BlitzSkillType, SkillType> = {
    [BlitzSkillType.Continuous]: SkillType.SKILL_TYPE_CONTINUOUS,
    [BlitzSkillType.Trigger]: SkillType.SKILL_TYPE_TRIGGER,
  };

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
      const constants: Record<string, number> = {};

      for (const key in skill) {
        const value = skill[key as keyof typeof skill];

        if (typeof value === "number") constants[key] = value;
      }

      skillDefinitions.skills[name] = {
        name: this.getString(skill.userString),
        effect: this.getString(skill.effectDescription),
        features: this.getString(skill.featuresDescription),
        tip: this.getString(skill.tipDescription),
        type: this.blitzSkillTypeToBlitzkit[skill.type],
        constants,
      };
    }

    return skillDefinitions;
  }
}
