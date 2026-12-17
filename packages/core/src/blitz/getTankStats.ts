import type { TanksStats } from "../types";
import { type FetchBlitzParams, fetchBlitz } from "./fetchBlitz";
import type { Region } from "./regions";

// TODO: generalize the WoTB and WG APIs into a proper interface
export async function getTankStats(
  region: Region,
  id: number,
  params?: FetchBlitzParams
) {
  const tankStats = await fetchBlitz<TanksStats>(region, "tanks/stats", {
    account_id: id,
    ...params,
  });

  return tankStats[id];
}
