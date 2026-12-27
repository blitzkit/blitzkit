import type { TankDefinition } from "@blitzkit/protos";
import usePromise from "react-promise-suspense";
import { filterTanks } from "../core/blitzkit/filterTanks";
import type { TankFilters } from "../stores/tankFilters";

// react-promise-suspense caches globally by inputs alone, so the tank list is
// part of them: otherwise callers filtering different lists with the same
// filters get each other's results
export function useFilteredTanks(
  tanks: TankDefinition[],
  filters: TankFilters,
  player?: number,
) {
  const filteredTanks = usePromise(
    () => filterTanks(filters, tanks, player),
    // react-promise-suspense has awful type annotations
    [filterTanks, tanks, filters, player] as any,
  );

  return filteredTanks;
}
