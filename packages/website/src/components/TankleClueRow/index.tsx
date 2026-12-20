import { alias, romanize } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import type { TankDefinition } from "@blitzkit/protos";
import { ArrowDownIcon, ArrowUpIcon } from "@radix-ui/react-icons";
import type { CSSProperties, ReactNode } from "react";
import { TANKLE_CLUES } from "../../config/tankle";
import {
  compareTankleClue,
  tankleClues,
  type TankleClues,
} from "../../core/blitzkit/tankle";
import { TankleClue, TankleClueResult } from "../../core/blitzkit/tankleClue";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { ClassIcon } from "../ClassIcon";
import { LazyImage } from "../LazyImage";
import { Text } from "../Text";
import styles from "./index.module.css";

interface CellProps {
  result?: TankleClueResult;
  // reveal order, left to right; empty cells don't animate
  index?: number;
  correct?: boolean;
  tank?: boolean;
  children?: ReactNode;
}

function Cell({ result, index, correct, tank, children }: CellProps) {
  return (
    <div
      className={styles.cell}
      data-result={result}
      data-filled={children !== undefined}
      data-revealing={index !== undefined}
      data-correct={correct === true}
      data-tank={tank || undefined}
      style={{ "--clue-index": index } as CSSProperties}
    >
      {children}
    </div>
  );
}

interface TankleClueRowProps {
  guess?: TankDefinition;
  target: TankDefinition;
}

export function TankleClueRow({ guess, target }: TankleClueRowProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();

  if (guess === undefined) {
    return (
      <>
        <Cell tank />
        {TANKLE_CLUES.map((clue) => (
          <Cell key={clue} />
        ))}
      </>
    );
  }

  const guessClues = tankleClues(guess);
  const targetClues = tankleClues(target);
  const correct = guess.id === target.id;

  function format(clue: TankleClue, clues: TankleClues) {
    switch (clue) {
      case TankleClue.Tier: {
        return romanize(clues.tier);
      }

      case TankleClue.Class: {
        return (
          <>
            <ClassIcon class={clues.class} width="1em" height="1em" />
            <span className={styles.classText}>
              {strings.common.tank_class_short[clues.class]}
            </span>
          </>
        );
      }

      case TankleClue.Nation: {
        return (
          <LazyImage
            className={styles.flag}
            src={alias("api", `nations/${clues.nation}/flags/circle.webp`)}
            title={
              strings.common.nations[
                clues.nation as keyof typeof strings.common.nations
              ]
            }
          />
        );
      }

      case TankleClue.Damage: {
        return clues.damage;
      }

      case TankleClue.Health: {
        return clues.health.toLocaleString();
      }

      case TankleClue.Height: {
        return literals(strings.common.units.m, {
          value: clues.height.toFixed(1),
        });
      }
    }
  }

  return (
    <>
      <Cell index={0} correct={correct} tank>
        <LazyImage
          className={styles.tankIcon}
          src={alias("api", `tanks/${guess.id}/icons/big.webp`)}
          alt=""
        />
        <Text className={styles.name} weight="medium">
          {unwrap(guess.name!)}
        </Text>
      </Cell>

      {TANKLE_CLUES.map((clue, index) => {
        const result = compareTankleClue(clue, guessClues, targetClues);

        return (
          <Cell key={clue} result={result} index={index + 1} correct={correct}>
            <Text className={styles.value}>{format(clue, guessClues)}</Text>
            {result === TankleClueResult.Higher && (
              <ArrowUpIcon className={styles.arrow} />
            )}
            {result === TankleClueResult.Lower && (
              <ArrowDownIcon className={styles.arrow} />
            )}
          </Cell>
        );
      })}
    </>
  );
}
