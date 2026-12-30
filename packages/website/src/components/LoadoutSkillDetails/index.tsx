import { MAX_SKILL_LEVEL } from "@blitzkit/core";
import { api } from "../../api/dynamic";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { describeSkillEffect } from "../../tankopedia/describe";
import { compareSkill } from "../../tankopedia/loadoutChanges";
import type { LoadoutDuel } from "../../types/loadoutDuel";
import { LoadoutDetails } from "../LoadoutDetails";
import { LoadoutDetailsHeader } from "../LoadoutDetailsHeader";
import { LoadoutEffects } from "../LoadoutEffects";

const skills = await api.skills();

interface LoadoutSkillDetailsProps {
  skill: string;
  level: number;
  getDuel?: () => LoadoutDuel;
}

export function LoadoutSkillDetails({
  skill,
  level,
  getDuel,
}: LoadoutSkillDetailsProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();
  const { name, effect, features, tip, effect_per_level } =
    skills.skills[skill];

  // Clicking a skill that isn't trained takes it to the top
  const shownLevel = level === 0 ? MAX_SKILL_LEVEL : level;

  let description: string | undefined;

  if (effect !== undefined) {
    description = unwrap(effect);

    if (effect_per_level !== undefined) {
      description = describeSkillEffect(
        description,
        effect_per_level,
        shownLevel,
      );
    }
  }

  return (
    <LoadoutDetails title={unwrap(name!)} description={description}>
      {features !== undefined && (
        <LoadoutDetailsHeader
          title={strings.tanks.loadout.skill_features}
          description={unwrap(features)}
        />
      )}

      {tip !== undefined && (
        <LoadoutDetailsHeader
          title={strings.tanks.loadout.skill_tip}
          description={unwrap(tip)}
        />
      )}

      {/* Keyed by the level since the effects otherwise stay as they opened */}
      {getDuel !== undefined && (
        <LoadoutEffects
          key={shownLevel}
          getDuel={getDuel}
          compare={({ environment }) =>
            compareSkill(environment, skill, shownLevel)
          }
        />
      )}
    </LoadoutDetails>
  );
}
