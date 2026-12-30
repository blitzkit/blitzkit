import {
  alias,
  MAX_SKILL_LEVEL,
  permanentSkills,
  romanize,
} from "@blitzkit/core";
import { PlusCircledIcon, TrashIcon } from "@radix-ui/react-icons";
import { api } from "../../api/dynamic";
import { useStrings } from "../../hooks/useStrings";
import type { LoadoutDuel } from "../../types/loadoutDuel";
import { Discriminator } from "../Discriminator";
import { IconButton } from "../IconButton";
import { LazyImage } from "../LazyImage";
import { LoadoutSection } from "../LoadoutSection";
import { LoadoutSkillDetails } from "../LoadoutSkillDetails";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const skills = await api.skills();

interface ContentProps {
  selected: Record<string, number>;
  // Missing where the skills aren't for any one tank, which shows no effects
  getDuel?: () => LoadoutDuel;
  onChange: (skill: string, level: number) => void;
}

function Content({ selected, getDuel, onChange }: ContentProps) {
  return (
    <div className={styles.skills}>
      {Object.entries(skills.classes).map(([tankClass, group]) => (
        <div key={tankClass} className={styles.row}>
          {group.skills.map((skill) => {
            const level = selected[skill];

            return (
              <Tooltip
                fixedWidth
                key={skill}
                tooltip={
                  <LoadoutSkillDetails
                    skill={skill}
                    level={level}
                    getDuel={getDuel}
                  />
                }
              >
                <IconButton
                  size="major"
                  radius="1"
                  color={
                    level === 0
                      ? "gray"
                      : permanentSkills.includes(skill)
                        ? undefined
                        : "amber"
                  }
                  variant={level === 0 ? "soft" : "solid"}
                  highContrast={level !== 0}
                  onClick={(event) => {
                    if (event.shiftKey) {
                      onChange(skill, level === 0 ? MAX_SKILL_LEVEL : 0);
                    } else {
                      onChange(
                        skill,
                        level === 0 ? MAX_SKILL_LEVEL : level - 1,
                      );
                    }
                  }}
                >
                  <LazyImage src={alias("api", `icons/skills/${skill}.webp`)} />
                  {level > 0 && (
                    <Discriminator inset="small">
                      {romanize(level)}
                    </Discriminator>
                  )}
                </IconButton>
              </Tooltip>
            );
          })}
        </div>
      ))}
    </div>
  );
}

interface LoadoutSkillsProps extends ContentProps {
  onClear: () => void;
  onMaximize: () => void;
}

export function LoadoutSkills({
  selected,
  getDuel,
  onChange,
  onClear,
  onMaximize,
}: LoadoutSkillsProps) {
  const strings = useStrings();

  return (
    <LoadoutSection
      title={strings.tanks.loadout.skills}
      actions={
        <>
          <IconButton
            color="red"
            variant="ghost"
            size="minor"
            onClick={onClear}
          >
            <TrashIcon />
          </IconButton>

          <IconButton
            highContrast
            color="gray"
            size="minor"
            variant="ghost"
            onClick={onMaximize}
          >
            <PlusCircledIcon />
          </IconButton>
        </>
      }
    >
      <Content selected={selected} getDuel={getDuel} onChange={onChange} />
    </LoadoutSection>
  );
}
