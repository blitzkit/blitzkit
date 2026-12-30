import { literals } from "@blitzkit/i18n";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  PaperPlaneIcon,
} from "@radix-ui/react-icons";
import { times } from "lodash-es";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import { api } from "../../api/dynamic";
import {
  TANKDLE_CLUES,
  TANKDLE_MAX_GUESSES,
  TANKDLE_RESULT_DELAY,
} from "../../config/tankdle";
import {
  TankdleClue,
  TankdleClueResult,
} from "../../core/blitzkit/tankdleClue";
import { useGuessSearch } from "../../hooks/useGuessSearch";
import { useStrings } from "../../hooks/useStrings";
import { GuessState } from "../../stores/guess";
import { Tankdle as TankdleStore } from "../../stores/tankdle";
import { Button } from "../Button";
import { GuessSearchField } from "../GuessSearchField";
import { GuessSearchResults } from "../GuessSearchResults";
import { TankdleClueRow } from "../TankdleClueRow";
import { TankdleResult } from "../TankdleResult";
import { TankdleStats } from "../TankdleStats";
import { Text } from "../Text";
import styles from "./index.module.css";

const tankDefinitions = await api.tanks();

export function Tankdle() {
  const strings = useStrings();

  const day = TankdleStore.use((state) => state.day);
  const tank = TankdleStore.use((state) => state.tank);
  const guesses = TankdleStore.use((state) => state.guesses);
  const guessState = TankdleStore.use((state) => state.guessState);
  const search = useGuessSearch(guesses);

  const target = tankDefinitions.tanks[tank];
  const finished = guessState !== GuessState.NotGuessed;
  // a game that was already over when the page opened skips the wait
  const [showResult, setShowResult] = useState(finished);

  useEffect(() => {
    if (!finished) {
      setShowResult(false);
      return;
    }

    // the last row gets to flip before the result takes over
    const timeout = setTimeout(() => setShowResult(true), TANKDLE_RESULT_DELAY);

    return () => clearTimeout(timeout);
  }, [finished]);

  const columnLabel = useCallback(
    (clue: TankdleClue) => {
      switch (clue) {
        case TankdleClue.Tier:
        case TankdleClue.Class:
        case TankdleClue.Nation:
          return strings.tanks.meta[clue];

        case TankdleClue.Damage:
        case TankdleClue.Health:
        case TankdleClue.Height:
          return strings.tankdle.columns[clue];
      }
    },
    [strings],
  );

  const handleGuess = useCallback(() => {
    const guess = search.selected;

    if (guess === null) return;

    const correct = guess.id === tank;
    const last = guesses.length + 1 >= TANKDLE_MAX_GUESSES;

    TankdleStore.mutate((draft) => {
      draft.guesses.push(guess.id);

      if (!correct && !last) return;

      draft.guessState = correct ? GuessState.Correct : GuessState.Incorrect;
      draft.totalGuesses++;
      draft.correctGuesses += correct ? 1 : 0;
      draft.streak = correct ? draft.streak + 1 : 0;
    });

    search.clear();
  }, [search, tank, guesses]);

  return (
    <div
      className={styles.tankdle}
      style={
        {
          "--clues": TANKDLE_CLUES.length,
          "--clue-count": TANKDLE_CLUES.length + 1,
        } as CSSProperties
      }
    >
      {/* On wide screens the stats sit in the banner instead */}
      <TankdleStats className={styles.stats} />

      {showResult ? (
        <TankdleResult
          day={day}
          target={target}
          guesses={guesses}
          correct={guessState === GuessState.Correct}
        />
      ) : (
        <>
          <div className={styles.legend}>
            {Object.values(TankdleClueResult).map((key) => (
              <div key={key} className={styles.key}>
                <span className={styles.swatch} data-result={key}>
                  {key === TankdleClueResult.Higher && <ArrowUpIcon />}
                  {key === TankdleClueResult.Lower && <ArrowDownIcon />}
                </span>
                <Text size="minor" lowContrast>
                  {strings.tankdle.legend[key]}
                </Text>
              </div>
            ))}
          </div>

          <div className={styles.board}>
            <div className={styles.grid}>
              <Text className={styles.column} size="minor" lowContrast>
                {strings.tanks.navigation.tank}
              </Text>

              {TANKDLE_CLUES.map((clue) => (
                <Text
                  key={clue}
                  className={styles.column}
                  size="minor"
                  lowContrast
                >
                  {columnLabel(clue)}
                </Text>
              ))}

              {times(TANKDLE_MAX_GUESSES, (index) => {
                const guess = guesses[index];

                return (
                  <TankdleClueRow
                    key={index}
                    guess={
                      guess === undefined
                        ? undefined
                        : tankDefinitions.tanks[guess]
                    }
                    target={target}
                  />
                );
              })}
            </div>
          </div>

          <div className={styles.search}>
            <div className={styles.results}>
              <GuessSearchResults search={search} />
            </div>

            <div className={styles.controls}>
              <GuessSearchField search={search} disabled={finished} />

              <Button
                disabled={finished || search.selected === null}
                onClick={handleGuess}
              >
                {strings.guesser.search.guess}
                <PaperPlaneIcon />
              </Button>
            </div>

            <Text size="minor" lowContrast align="center">
              {literals(strings.tankdle.guesses, {
                count: guesses.length,
                max: TANKDLE_MAX_GUESSES,
              })}
            </Text>
          </div>
        </>
      )}
    </div>
  );
}
