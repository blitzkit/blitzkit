import { literals } from "@blitzkit/i18n";
import { ArrowRightIcon, PaperPlaneIcon } from "@radix-ui/react-icons";
import { times } from "lodash-es";
import { useCallback, type CSSProperties } from "react";
import { api } from "../../api/dynamic";
import { TANKLE_CLUES, TANKLE_MAX_GUESSES } from "../../config/tankle";
import { randomTankleTank } from "../../core/blitzkit/tankle";
import { TankleClue } from "../../core/blitzkit/tankleClue";
import { useGuessSearch } from "../../hooks/useGuessSearch";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { GuessState } from "../../stores/guess";
import { Tankle as TankleStore } from "../../stores/tankle";
import { Button } from "../Button";
import { GuessSearchField } from "../GuessSearchField";
import { GuessSearchResults } from "../GuessSearchResults";
import { TankleClueRow } from "../TankleClueRow";
import { Text } from "../Text";
import styles from "./index.module.css";

const tankDefinitions = await api.tanks();

export function Tankle() {
  const strings = useStrings();
  const unwrap = useUnwrapper();

  const tank = TankleStore.use((state) => state.tank);
  const guesses = TankleStore.use((state) => state.guesses);
  const guessState = TankleStore.use((state) => state.guessState);
  const correctGuesses = TankleStore.use((state) => state.correctGuesses);
  const totalGuesses = TankleStore.use((state) => state.totalGuesses);
  const streak = TankleStore.use((state) => state.streak);
  const search = useGuessSearch(guesses);

  const target = tankDefinitions.tanks[tank];
  const columnLabel = useCallback(
    (clue: TankleClue) => {
      switch (clue) {
        case TankleClue.Tier:
        case TankleClue.Class:
        case TankleClue.Nation:
        case TankleClue.Type:
          return strings.tanks.meta[clue];

        case TankleClue.GunType:
        case TankleClue.Health:
        case TankleClue.Damage:
        case TankleClue.Reload:
          return strings.tankle.columns[clue];
      }
    },
    [strings],
  );
  const notGuessed = guessState === GuessState.NotGuessed;

  const handleClick = useCallback(() => {
    if (!notGuessed) {
      TankleStore.mutate((draft) => {
        draft.tank = randomTankleTank();
        draft.guesses = [];
        draft.guessState = GuessState.NotGuessed;
      });

      search.clear();
      return;
    }

    const guess = search.selected;

    if (guess === null) return;

    const correct = guess.id === tank;
    const last = guesses.length + 1 >= TANKLE_MAX_GUESSES;

    TankleStore.mutate((draft) => {
      draft.guesses.push(guess.id);

      if (!correct && !last) return;

      draft.guessState = correct ? GuessState.Correct : GuessState.Incorrect;
      draft.totalGuesses++;
      draft.correctGuesses += correct ? 1 : 0;
      draft.streak = correct ? draft.streak + 1 : 0;
    });

    search.clear();
  }, [notGuessed, search, tank, guesses]);

  return (
    <div
      className={styles.tankle}
      style={
        {
          "--clues": TANKLE_CLUES.length,
          "--clue-count": TANKLE_CLUES.length + 1,
        } as CSSProperties
      }
    >
      <div className={styles.board}>
        <div className={styles.grid}>
          <Text className={styles.column} size="minor" lowContrast>
            {strings.tanks.navigation.tank}
          </Text>

          {TANKLE_CLUES.map((clue) => (
            <Text key={clue} className={styles.column} size="minor" lowContrast>
              {columnLabel(clue)}
            </Text>
          ))}

          {times(TANKLE_MAX_GUESSES, (index) => {
            const guess = guesses[index];

            return (
              <TankleClueRow
                key={index}
                guess={
                  guess === undefined ? undefined : tankDefinitions.tanks[guess]
                }
                target={target}
              />
            );
          })}
        </div>
      </div>

      <div className={styles.status}>
        {guessState === GuessState.Correct && (
          <Text
            className={styles.result}
            size="major"
            weight="bold"
            color="green"
          >
            {literals(
              strings.tankle[
                guesses.length === 1 ? "correct_single" : "correct"
              ],
              { count: guesses.length },
            )}
          </Text>
        )}

        {guessState === GuessState.Incorrect && (
          <Text className={styles.result} size="major" weight="bold">
            {literals(strings.tankle.answer, {
              tank: unwrap(target.name!),
            })}
          </Text>
        )}

        <Text lowContrast>
          {literals(strings.tankle.guesses, {
            count: guesses.length,
            max: TANKLE_MAX_GUESSES,
          })}
        </Text>

        <Text>
          {literals(strings.guesser.stats, {
            correct: correctGuesses,
            total: totalGuesses,
            streak,
          })}
        </Text>
      </div>

      <div className={styles.search}>
        <div className={styles.controls}>
          <GuessSearchField
            search={search}
            disabled={!notGuessed}
            className={styles.field}
          />

          <Button
            disabled={notGuessed && search.selected === null}
            onClick={handleClick}
          >
            {notGuessed ? (
              <>
                {strings.guesser.search.guess}
                <PaperPlaneIcon />
              </>
            ) : (
              <>
                {strings.guesser.search.next}
                <ArrowRightIcon />
              </>
            )}
          </Button>
        </div>

        <GuessSearchResults search={search} />
      </div>
    </div>
  );
}
