import { BlitzTankClass } from "@blitzkit/core";

import { SkillDefinitions } from "@blitzkit/protos";
import { Cache } from "../cache";
import { ServerBlitzKitAPI7 } from "./7_provisions";

export abstract class ServerBlitzKitAPI8 extends ServerBlitzKitAPI7 {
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
      const values: Record<string, number> = {};

      for (const key in skill) {
        const value = skill[key as keyof typeof skill];

        if (typeof value === "number") values[key] = value;
      }

      skillDefinitions.constants[name] = { values };
      skillDefinitions.strings[name] = {
        name: this.getString(skill.userString),
        effect: this.getString(skill.effectDescription),
        features: this.getOptionalString(skill.featuresDescription),
        tip: this.getOptionalString(skill.tipDescription),
      };
    }

    return skillDefinitions;
  }
}
