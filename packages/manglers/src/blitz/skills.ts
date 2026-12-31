import { BlitzTankClass, TankmenAvatar } from "@blitzkit/core";
import { SkillDefinitions } from "@blitzkit/protos";
import { Mangler } from "../abstraction/mangler";
import { blitzSkillTypeToBlitzkit } from "../constants/blitzSkillTypeToBlitzkit";
import { blitzTankClassToBlitzkit } from "../constants/blitzTankClassToBlitzkit";

export class Skills extends Mangler {
  game = "wotb";
  version = 1;

  async staticInputs(set: Set<string>) {
    set.add("Data/XML/item_defs/tankmen/avatar.xml");
  }

  async dynamicInputs() {}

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

      skillDefinitions.skills[name] = {
        name: skill.userString,
        effect: skill.effectDescription,
        features: skill.featuresDescription,
        tip: skill.tipDescription,
        type: blitzSkillTypeToBlitzkit[skill.type],
      };
    }

    return SkillDefinitions.encode(skillDefinitions).finish();
  }
}
