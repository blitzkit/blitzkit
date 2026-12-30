import type { TankDefinition } from "@blitzkit/protos";
import locales from "@blitzkit/i18n/locales.json";
import { useCallback, useRef } from "react";
import { api } from "../../api/dynamic";
import { filterTanks } from "../../core/blitzkit/filterTanks";
import { searchTanks } from "../../core/blitzkit/searchTanks";
import { withLocale } from "../../hocs/withLocale";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { App } from "../../stores/app";
import { TankFilters } from "../../stores/tankFilters";
import { SearchBar } from "../SearchBar";
import { TankSearchSort } from "../TankSearchSort";

interface TankSearchBarProps {
  onSelect?: (tank: TankDefinition) => void;
}

const tankDefinitions = await api.tanks();
const tanks = Object.values(tankDefinitions.tanks);

export const TankSearchBar = withLocale(Content);

function Content({ onSelect }: TankSearchBarProps) {
  const strings = useStrings();
  const locale = useLocale();

  const submitting = useRef(false);

  const handleSubmit = useCallback(
    async (search: string) => {
      // Pressing Enter again while filtering would select the tank twice
      if (submitting.current) return;

      submitting.current = true;

      const { wargaming } = App.state.logins;
      const filtered = await filterTanks(
        TankFilters.state,
        tanks,
        wargaming?.id,
      ).finally(() => {
        submitting.current = false;
      });
      const [topResult] = searchTanks(search, filtered);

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
