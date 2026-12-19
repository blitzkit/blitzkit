import { getTankStats, idToRegion } from "@blitzkit/core";
import type { PlaylistStats } from "../../stores/playlist";

// Keyed by tank id; empty when no account is logged in
export async function fetchPlaylistStats(id: number | undefined) {
  const stats = new Map<number, PlaylistStats>();

  if (id === undefined) return stats;

  const region = idToRegion(id);
  const statsList = await getTankStats(region, id);

  // The account hides its stats
  if (statsList === null) return stats;

  for (const tankStats of statsList) {
    stats.set(tankStats.tank_id, {
      battles: tankStats.all.battles,
      wins: tankStats.all.wins,
      last: tankStats.last_battle_time,
    });
  }

  return stats;
}
