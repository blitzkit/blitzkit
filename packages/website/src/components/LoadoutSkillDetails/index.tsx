import { MAX_SKILL_LEVEL } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n/src/literals";
import type { I18nString } from "@blitzkit/protos";
import { range } from "lodash-es";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { describeSkill, skillEffect } from "../../tankopedia/describe";
import { LoadoutDetails } from "../LoadoutDetails";
import styles from "./index.module.css";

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
  const effectText = unwrap(effect!);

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
        <>
          <span className={styles.heading}>
            {strings.tanks.loadout.skill_features}
          </span>
          <span className={styles.text}>{describe(features)}</span>
        </>
      )}

      {tip !== undefined && (
        <>
          <span className={styles.heading}>
            {strings.tanks.loadout.skill_tip}
          </span>
          <span className={styles.text}>{describe(tip)}</span>
        </>
      )}

      <div className={styles.levels}>
        <div className={styles.level} data-reached>
          <span className={styles.heading}>
            {strings.tanks.loadout.skill_level}
          </span>
          <span className={styles.heading}>
            {strings.tanks.loadout.skill_effect}
          </span>
        </div>

        {range(1, MAX_SKILL_LEVEL + 1).map((row) => (
          <div key={row} className={styles.level} data-reached={row <= level}>
            <span>{row}</span>
            <span>
              {literals(strings.units.percentage, {
                value: skillEffect(effectText, constants, row),
              })}
            </span>
          </div>
        ))}
      </div>
    </LoadoutDetails>
  );
}
