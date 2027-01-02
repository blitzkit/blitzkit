import { SkillType } from "@blitzkit/protos";
import { BlitzSkillType } from "../types/tankmenAvatar";

export const BLITZ_SKILL_TYPE_TO_BLITZKIT: Record<BlitzSkillType, SkillType> = {
  [BlitzSkillType.Continuous]: SkillType.SKILL_TYPE_CONTINUOUS,
  [BlitzSkillType.Trigger]: SkillType.SKILL_TYPE_TRIGGER,
};
