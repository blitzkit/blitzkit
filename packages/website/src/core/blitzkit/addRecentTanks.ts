import { uniqBy } from "lodash-es";
import { RECENT_TANKS_LIMIT } from "../../config/recentTanks";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import type { RecentTank } from "../../types/recentTank";
import { toRecentTank } from "./toRecentTank";

export function addRecentTanks(tanks: RecentTank[]) {
  const added = tanks.slice(0, RECENT_TANKS_LIMIT).map(toRecentTank);

  TankopediaPersistent.mutate((draft) => {
    draft.recentTanks = uniqBy([...added, ...draft.recentTanks], "id").slice(
      0,
      RECENT_TANKS_LIMIT,
    );
  });
}
