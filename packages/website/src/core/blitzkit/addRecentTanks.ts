import { pick, uniqBy } from "lodash-es";
import { RECENT_TANKS_LIMIT } from "../../config/recentTanks";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import type { RecentTank } from "../../types/recentTank";

export function addRecentTanks(tanks: RecentTank[]) {
  const added = tanks
    .slice(0, RECENT_TANKS_LIMIT)
    .map((tank) => pick(tank, "id", "slug", "name", "nation", "class", "type"));

  TankopediaPersistent.mutate((draft) => {
    draft.recentTanks = uniqBy([...added, ...draft.recentTanks], "id").slice(
      0,
      RECENT_TANKS_LIMIT,
    );
  });
}
