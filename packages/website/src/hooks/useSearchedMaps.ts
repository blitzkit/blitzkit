import fuzzysort from "fuzzysort";
import { useMemo } from "react";
import { api } from "../api/dynamic";
import { MapFilters } from "../stores/mapFilters";
import { useUnwrapper } from "./useUnwrapper";

const maps = await api.maps();

const modelMaps = Object.values(maps.maps).filter(
  (map) => map.model_id === map.id,
);

export function useSearchedMaps() {
  const unwrap = useUnwrapper();

  const search = MapFilters.use((state) => state.search);

  const entries = useMemo(
    () =>
      modelMaps
        .map((map) => ({ map, name: unwrap(map.name!) }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [unwrap],
  );

  return useMemo(() => {
    if (search === null) {
      return entries.map(({ map }) => map);
    }

    return fuzzysort
      .go(search, entries, { key: "name" })
      .map((result) => result.obj.map);
  }, [entries, search]);
}
