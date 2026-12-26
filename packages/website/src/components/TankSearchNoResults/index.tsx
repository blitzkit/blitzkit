import { useCallback } from "react";
import { useStrings } from "../../hooks/useStrings";
import { TankFilters } from "../../stores/tankFilters";
import { NoResults } from "../NoResults";

interface TankSearchNoResultsProps {
  type?: "filters" | "search";
}

export function TankSearchNoResults({
  type = "filters",
}: TankSearchNoResultsProps) {
  const strings = useStrings();
  const clear = useCallback(() => {
    TankFilters.set(TankFilters.initial);
  }, []);

  return (
    <NoResults
      body={strings.website.common.tank_search.no_tanks_found.body}
      action={
        type === "filters"
          ? strings.website.common.tank_search.no_tanks_found.clear_filters
          : strings.website.common.tank_search.no_tanks_found.search_again
      }
      onAction={clear}
    />
  );
}
