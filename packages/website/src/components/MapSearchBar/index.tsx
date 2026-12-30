import locales from "@blitzkit/i18n/locales.json";
import { useCallback } from "react";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useLocale } from "../../hooks/useLocale";
import { useSearchedMaps } from "../../hooks/useSearchedMaps";
import { useStrings } from "../../hooks/useStrings";
import { MapFilters } from "../../stores/mapFilters";
import { SearchBar } from "../SearchBar";

export const MapSearchBar = withErrorWrapper(withLocale(Content));

function Content() {
  const strings = useStrings();
  const locale = useLocale();
  const results = useSearchedMaps();

  const handleSubmit = useCallback(() => {
    const [topResult] = results;

    if (topResult === undefined) {
      return;
    }

    const prefix = locale === locales.default ? "" : `/${locale}`;

    window.location.href = `${prefix}/maps/${topResult.slug}`;
  }, [results, locale]);

  return (
    <SearchBar
      filters={MapFilters}
      placeholder={strings.maps.search}
      onSubmit={handleSubmit}
    />
  );
}
