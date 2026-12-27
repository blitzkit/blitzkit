import { pick } from "lodash-es";
import type { RecentTank } from "../../types/recentTank";

export function toRecentTank(tank: RecentTank) {
  return pick(
    tank,
    "id",
    "slug",
    "name",
    "nation",
    "class",
    "type",
  ) satisfies RecentTank;
}
