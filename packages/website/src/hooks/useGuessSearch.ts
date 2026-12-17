import { SEARCH_KEYS } from "@blitzkit/core";
import type { TankDefinition } from "@blitzkit/protos";
import fuzzysort from "fuzzysort";
import { useCallback, useRef, useState } from "react";
import { api } from "../api/dynamic";
import { GUESS_SEARCH_RESULTS } from "../config/guessSearch";
import { awaitableTankNames } from "../core/awaitables/tankNames";

const { go } = fuzzysort;

const [tankNames, tankDefinitions] = await Promise.all([
  awaitableTankNames,
  api.tanks(),
]);

export type GuessSearch = ReturnType<typeof useGuessSearch>;

// tanks in `exclude` never show up, like ones already guessed
export function useGuessSearch(exclude: number[] = []) {
  const input = useRef<HTMLInputElement>(null);
  const excluded = useRef(exclude);
  const [results, setResults] = useState<TankDefinition[] | null>(null);
  const [selected, setSelected] = useState<TankDefinition | null>(null);

  excluded.current = exclude;

  const requestSearch = useCallback(() => {
    if (!input.current) return;

    setSelected(null);

    const trimmed = input.current.value.trim();

    if (trimmed.length === 0) {
      setResults(null);
      return;
    }

    const searchResults = go(trimmed, tankNames, {
      keys: SEARCH_KEYS,
      limit: GUESS_SEARCH_RESULTS + excluded.current.length,
    });

    setResults(
      searchResults
        .filter((result) => !excluded.current.includes(result.obj.id))
        .slice(0, GUESS_SEARCH_RESULTS)
        .map((result) => tankDefinitions.tanks[result.obj.id]),
    );
  }, []);

  const select = useCallback((tank: TankDefinition, name: string) => {
    if (!input.current) return;

    input.current.value = name;
    setSelected(tank);
    setResults(null);
  }, []);

  const deselect = useCallback(() => {
    setSelected(null);
  }, []);

  const clear = useCallback(() => {
    if (input.current) input.current.value = "";

    setSelected(null);
    setResults(null);
  }, []);

  return {
    input,
    results,
    selected,
    requestSearch,
    select,
    deselect,
    clear,
  };
}
