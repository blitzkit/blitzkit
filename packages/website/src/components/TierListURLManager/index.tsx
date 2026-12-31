import { useEffect } from "react";
import { parse, stringify } from "urlon";
import { api } from "../../api/dynamic";
import { TIER_LIST_COLORS } from "../../config/tierList";
import { TierList } from "../../stores/tierList";

const tankDefinitions = await api.tanks();

function writeURL(rows: TierList["rows"]) {
  const search = new URLSearchParams(window.location.search);

  search.set("state", stringify(rows));

  window.history.replaceState(
    window.history.state,
    "",
    `${window.location.pathname}?${search.toString()}`,
  );
}

// Keeps the rows and the url in sync, so the url is always shareable
// TODO: go back to an astro script asap once safari 27 is widely adopted.
// Converted to react in cd22510ae only so that IslandQueue can queue it
export function TierListURLManager() {
  useEffect(() => {
    // Rows come from the url on load...
    const state = new URLSearchParams(window.location.search).get("state");

    if (state !== null) {
      const rows: TierList["rows"] = parse(state);

      TierList.mutate((draft) => {
        // Tanks and colors that no longer exist are dropped rather than trusted
        draft.rows = rows.map((row, index) => {
          const color = TIER_LIST_COLORS.includes(row.color)
            ? row.color
            : TIER_LIST_COLORS[index % TIER_LIST_COLORS.length];
          const tanks = row.tanks.filter((id) => id in tankDefinitions.tanks);

          return { name: row.name, color, tanks };
        });
      });
    }

    // ...and are written back whenever they change
    writeURL(TierList.state.rows);

    return TierList.on((state) => state.rows, writeURL);
  }, []);

  return null;
}
