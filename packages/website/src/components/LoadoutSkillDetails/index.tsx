import { MAX_SKILL_LEVEL } from "@blitzkit/core";
import type { I18nString } from "@blitzkit/protos";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { describeSkill } from "../../tankopedia/describe";
import { LoadoutDetails } from "../LoadoutDetails";
import { LoadoutDetailsHeader } from "../LoadoutDetailsHeader";

const skills = await api.skills();

interface LoadoutSkillDetailsProps {
  skill: string;
  level: number;
}

export function LoadoutSkillDetails({
  skill,
  level,
}: LoadoutSkillDetailsProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();
  const { name, effect, features, tip } = skills.strings[skill];
  const constants = skills.constants[skill];

  // Clicking a skill that isn't trained takes it to the top
  const shownLevel = level === 0 ? MAX_SKILL_LEVEL : level;

  const describe = useCallback(
    (text: I18nString) => describeSkill(unwrap(text), constants, shownLevel),
    [unwrap, constants, shownLevel],
  );

  return (
    <LoadoutDetails
      title={unwrap(name!)}
      description={describe(effect!) ?? undefined}
    >
      {features !== undefined && (
        <LoadoutDetailsHeader
          title={strings.tanks.loadout.skill_features}
          description={describe(features) ?? undefined}
        />
      )}

      {tip !== undefined && (
        <LoadoutDetailsHeader
          title={strings.tanks.loadout.skill_tip}
          description={describe(tip) ?? undefined}
        />
      )}
    </LoadoutDetails>
  );
}
