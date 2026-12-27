import { getTankStats, idToRegion } from "@blitzkit/core";
import { useEffect, useState } from "react";
import { api } from "../api/dynamic";
import { App } from "../stores/app";
import { inferResearchedTanks } from "../tankopedia/inferResearchedTanks";

const tankDefinitions = await api.tanks();

// Tanks Wargaming has stats of for the signed in player, which is the closest
// its API gets to researched ones. It includes tanks without a single battle,
// yet misses some that led to the ones it lists, which are inferred. Null until
// they're known, which never happens when signed out
export function useResearchedTanks() {
  const player = App.useDeferred(
    (state) => state.logins.wargaming?.id,
    undefined,
  );
  const [researched, setResearched] = useState<Set<number> | null>(null);

  useEffect(() => {
    setResearched(null);

    if (player === undefined) return;

    let cancelled = false;

    async function load(id: number) {
      const region = idToRegion(id);
      const stats = await getTankStats(region, id, { fields: "tank_id" });

      if (cancelled) return;

      const known = stats === null ? [] : stats.map(({ tank_id }) => tank_id);

      setResearched(inferResearchedTanks(tankDefinitions, known));
    }

    load(player);

    return () => {
      cancelled = true;
    };
  }, [player]);

  return researched;
}
