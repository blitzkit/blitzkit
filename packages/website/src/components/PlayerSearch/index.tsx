import {
  searchPlayersAcrossRegions,
  type AccountListWithServer,
} from "@blitzkit/core";
import { PersonIcon } from "@radix-ui/react-icons";
import { debounce } from "lodash-es";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useErrorBoundary } from "react-error-boundary";
import { useStrings } from "../../hooks/useStrings";
import { classNames } from "../../ui/classNames";
import { SearchResults } from "../SearchResults";
import { Spinner } from "../Spinner";
import { Text } from "../Text";
import { TextField } from "../TextField";
import styles from "./index.module.css";

export type PlayerSearchResult = AccountListWithServer[number];

interface PlayerSearchProps {
  limit: number;
  onSelect: (player: PlayerSearchResult) => void;
  className?: string;
}

// A player name field with the matches across every region listed below it
export function PlayerSearch({
  limit,
  onSelect,
  className,
}: PlayerSearchProps) {
  const strings = useStrings();
  const { showBoundary } = useErrorBoundary();
  const input = useRef<HTMLInputElement>(null);
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<AccountListWithServer | null>(null);

  const search = useCallback(async () => {
    // Unmounted before the debounce fired
    if (input.current === null) return;

    const sanitized = input.current.value.trim();

    if (sanitized.length === 0) {
      setSearching(false);
      return;
    }

    const found = await searchPlayersAcrossRegions(sanitized, limit);

    // Unmounted, typed over or cleared while in flight
    if (input.current === null || input.current.value.trim() !== sanitized) {
      return;
    }

    setSearching(false);
    setResults(found);
  }, [limit]);

  const performSearch = useMemo(
    () => debounce(() => search().catch(showBoundary), 500),
    [search, showBoundary],
  );

  useEffect(() => () => performSearch.cancel(), [performSearch]);

  const handleChange = useCallback(() => {
    const sanitized = input.current!.value.trim();

    if (sanitized.length === 0) {
      performSearch.cancel();
      setSearching(false);
      setResults(null);
      return;
    }

    setSearching(true);
    performSearch();
  }, [performSearch]);

  return (
    <div className={classNames(styles["player-search"], className)}>
      <TextField
        placeholder={strings.common.search.hint_players}
        ref={input}
        onChange={handleChange}
      >
        <PersonIcon />
      </TextField>

      {(searching || results !== null) && (
        <div className={styles.results}>
          {searching && (
            <Text lowContrast className={styles.searching}>
              <Spinner />
              {strings.common.search.searching}
            </Text>
          )}

          {!searching && results !== null && results.length === 0 && (
            <Text lowContrast>{strings.common.search.no_results}</Text>
          )}

          {!searching && results !== null && results.length > 0 && (
            <SearchResults.Root className={styles.list}>
              {results.map((result) => (
                <SearchResults.Item
                  key={`${result.region}-${result.account_id}`}
                  text={result.nickname}
                  discriminator={strings.common.regions.short[result.region]}
                  onClick={() => onSelect(result)}
                />
              ))}
            </SearchResults.Root>
          )}
        </div>
      )}
    </div>
  );
}
