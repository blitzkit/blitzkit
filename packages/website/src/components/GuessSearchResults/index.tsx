import { alias, romanize } from "@blitzkit/core";
import type { GuessSearch } from "../../hooks/useGuessSearch";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Card } from "../Card";
import { ClassIcon } from "../ClassIcon";
import { LazyImage } from "../LazyImage";
import { SearchResults } from "../SearchResults";
import { Text } from "../Text";
import styles from "./index.module.css";

interface GuessSearchResultsProps {
  search: GuessSearch;
}

export function GuessSearchResults({ search }: GuessSearchResultsProps) {
  const strings = useStrings();
  const unwrap = useUnwrapper();

  return (
    <div className={styles.results}>
      {search.results !== null && (
        <Card>
          {search.results.length === 0 && (
            <div className={styles.empty}>
              <Text color="gray">{strings.common.search.no_results}</Text>
            </div>
          )}

          <SearchResults.Root>
            {search.results.map((result) => (
              <SearchResults.Item
                key={result.id}
                text={unwrap(result.name!)}
                prefix={
                  <LazyImage
                    src={alias(
                      "api",
                      `nations/${result.nation}/flags/circle.webp`,
                    )}
                  />
                }
                discriminator={
                  <>
                    <ClassIcon class={result.class} width="1em" height="1em" />
                    {romanize(result.tier)}
                  </>
                }
                onClick={() => search.select(result, unwrap(result.name!))}
              />
            ))}
          </SearchResults.Root>
        </Card>
      )}
    </div>
  );
}
