import type { TankDefinition } from "@blitzkit/protos";
import locales from "@blitzkit/i18n/locales.json";
import { useCallback } from "react";
import { searchTanks } from "../../core/blitzkit/searchTanks";
import { withLocale } from "../../hocs/withLocale";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { TankFilters } from "../../stores/tankFilters";
import { SearchBar } from "../SearchBar";
import { TankSearchSort } from "../TankSearchSort";

interface TankSearchBarProps {
  onSelect?: (tank: TankDefinition) => void;
}

export const TankSearchBar = withLocale(Content);

function Content({ onSelect }: TankSearchBarProps) {
  const strings = useStrings();
  const locale = useLocale();

  const handleSubmit = useCallback(
    (search: string) => {
      const [topResult] = searchTanks(search);

      if (topResult === undefined) return;

      if (onSelect !== undefined) {
        onSelect(topResult);

        return;
      }

      const prefix = locale === locales.default ? "" : `/${locale}`;
      window.location.href = `${prefix}/tanks/${topResult.slug}`;
    },
    [onSelect, locale],
  );

  return (
    <SearchBar
      filters={TankFilters}
      placeholder={strings.website.common.tank_search.search_bar_hint}
      onSubmit={handleSubmit}
    >
      <TankSearchSort />
    </SearchBar>
  );
}
