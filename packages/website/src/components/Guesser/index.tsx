import { romanize } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import {
  ArrowRightIcon,
  CheckIcon,
  EyeOpenIcon,
  MixerVerticalIcon,
  PaperPlaneIcon,
  StarFilledIcon,
  TrashIcon,
} from "@radix-ui/react-icons";
import type { QuicklimeEvent } from "quicklime";
import { useEffect } from "react";
import { api } from "../../api/dynamic";
import { awaitableTiers } from "../../core/awaitables/tiers";
import { useGuessSearch } from "../../hooks/useGuessSearch";
import { useStrings } from "../../hooks/useStrings";
import { Guess, GuessState } from "../../stores/guess";
import { AlertDialog } from "../AlertDialog";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { GuessSearchField } from "../GuessSearchField";
import { GuessSearchResults } from "../GuessSearchResults";
import { IconButton } from "../IconButton";
import { TRANSITION_ANIMATION_TIME, transitionEvent } from "../Lighting";
import { Text } from "../Text";
import styles from "./index.module.css";

const [tankDefinitions, TIERS] = await Promise.all([
  api.tanks(),
  awaitableTiers,
]);

// resolves once the lights have fully receded
function waitForDarkness() {
  return new Promise<void>((resolve) => {
    function done() {
      clearTimeout(fallback);
      transitionEvent.off(handleTransition);
      resolve();
    }

    function handleTransition(event: QuicklimeEvent<number>) {
      if (event.data === 0) done();
    }

    // in case the renderer isn't animating (e.g. hidden tab)
    const fallback = setTimeout(done, (TRANSITION_ANIMATION_TIME + 0.5) * 1000);

    transitionEvent.on(handleTransition);
  });
}

const ids = Object.keys(tankDefinitions.tanks);

export function Guesser() {
  const strings = useStrings();
  const search = useGuessSearch();

  const tank = Guess.use((state) => state.tank);
  const guessState = Guess.use((state) => state.guessState);
  const correctGuesses = Guess.use((state) => state.correctGuesses);
  const totalGuesses = Guess.use((state) => state.totalGuesses);
  const helpingReveal = Guess.use((state) => state.helpingReveal);
  const advancing = Guess.use((state) => state.advancing);
  const streak = Guess.use((state) => state.streak);
  const { selected } = search;
  const tiers = Guess.use((state) => state.tiers);
  const allTiersSelected = tiers.length === TIERS.length;

  useEffect(() => {
    if (guessState !== GuessState.NotGuessed) search.deselect();
  }, [guessState]);

  return (
    <div className={styles.guesser}>
      <GuessSearchResults search={search} />

      <Text lowContrast>
        {allTiersSelected
          ? literals(strings.guesser.stats, {
              correct: correctGuesses,
              total: totalGuesses,
              streak,
            })
          : strings.guesser.stats_untracked}
      </Text>

      <div className={styles.controls}>
        <DropdownMenu.Root modal={false}>
          <DropdownMenu.Trigger asChild>
            <IconButton variant="surface" color="gray">
              <MixerVerticalIcon />
            </IconButton>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content align="start">
              {TIERS.map((tier) => {
                const isSelected = tiers.includes(tier);

                return (
                  <DropdownMenu.CheckboxItem
                    checked={isSelected}
                    key={tier}
                    onClick={(event) => {
                      event.preventDefault();

                      Guess.mutate((draft) => {
                        if (isSelected) {
                          if (draft.tiers.length === 1) return;
                          draft.tiers = draft.tiers.filter((t) => t !== tier);
                        } else {
                          draft.tiers = [...draft.tiers, tier];
                        }
                      });
                    }}
                  >
                    <DropdownMenu.ItemIndicator>
                      <CheckIcon />
                    </DropdownMenu.ItemIndicator>

                    {literals(strings.guesser.tier, {
                      tier: romanize(tier),
                    })}
                  </DropdownMenu.CheckboxItem>
                );
              })}

              <DropdownMenu.Separator />

              <DropdownMenu.Item
                onClick={(event) => {
                  event.preventDefault();

                  Guess.mutate((draft) => {
                    draft.tiers = Guess.initial.tiers;
                  });
                }}
              >
                {strings.guesser.select_all}
                <StarFilledIcon />
              </DropdownMenu.Item>

              <DropdownMenu.Item
                onClick={(event) => {
                  event.preventDefault();

                  Guess.mutate((draft) => {
                    // at least one tier must stay selected
                    draft.tiers = [Math.max(...TIERS)];
                  });
                }}
              >
                {strings.guesser.clear}
                <TrashIcon />
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <AlertDialog.Root>
          <AlertDialog.Trigger asChild>
            <IconButton
              color="gray"
              variant="surface"
              disabled={guessState !== GuessState.NotGuessed}
            >
              <EyeOpenIcon />
            </IconButton>
          </AlertDialog.Trigger>

          <AlertDialog.Portal>
            <AlertDialog.Overlay>
              <AlertDialog.Content>
                <AlertDialog.Title>
                  {strings.guesser.help.title}
                </AlertDialog.Title>
                <AlertDialog.Description>
                  {strings.guesser.help.description}
                </AlertDialog.Description>

                <AlertDialog.Actions>
                  <AlertDialog.Cancel asChild>
                    <Button variant="surface" color="gray">
                      {strings.guesser.help.cancel}
                    </Button>
                  </AlertDialog.Cancel>

                  <AlertDialog.Action asChild>
                    <Button
                      color="red"
                      onClick={() => {
                        Guess.mutate((draft) => {
                          draft.helpingReveal = true;
                        });
                      }}
                    >
                      {strings.guesser.help.reveal}
                    </Button>
                  </AlertDialog.Action>
                </AlertDialog.Actions>
              </AlertDialog.Content>
            </AlertDialog.Overlay>
          </AlertDialog.Portal>
        </AlertDialog.Root>

        <GuessSearchField
          search={search}
          disabled={guessState !== GuessState.NotGuessed}
          className={styles.field}
        />

        <Button
          color={
            guessState === GuessState.NotGuessed && selected === null
              ? "red"
              : undefined
          }
          onClick={() => {
            if (guessState === GuessState.NotGuessed) {
              const correct =
                selected !== null && selected.id === tank && !helpingReveal;

              Guess.mutate((draft) => {
                draft.guessState = correct
                  ? GuessState.Correct
                  : GuessState.Incorrect;
                draft.totalGuesses++;
                draft.correctGuesses +=
                  correct && draft.tiers.length === TIERS.length ? 1 : 0;
                draft.streak = correct ? draft.streak + 1 : 0;
              });
            } else {
              if (advancing) return;

              const filteredIds = ids.filter((id) => {
                const tank = tankDefinitions.tanks[Number(id)];
                return tiers.includes(tank.tier);
              });
              const id = Number(
                filteredIds[Math.floor(Math.random() * filteredIds.length)],
              );
              const tank = tankDefinitions.tanks[id];

              Guess.mutate((draft) => {
                draft.advancing = true;
              });

              waitForDarkness().then(() => {
                Guess.mutate((draft) => {
                  draft.tank = tank.id;
                  draft.guessState = GuessState.NotGuessed;
                  draft.helpingReveal = false;
                  draft.advancing = false;
                });

                search.clear();
              });
            }
          }}
        >
          {guessState === GuessState.NotGuessed ? (
            <>
              {strings.guesser.search[selected === null ? "skip" : "guess"]}
              {selected === null ? <ArrowRightIcon /> : <PaperPlaneIcon />}
            </>
          ) : (
            <>
              {strings.guesser.search.next}
              <ArrowRightIcon />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
