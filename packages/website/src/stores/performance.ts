import type { Samples } from "@blitzkit/protos";
import { Soapstone } from "soapstone";
import type { PerformanceStatName } from "../config/performanceStats";
import type { DirectedSort } from "../types/directedSort";
import { SortDirection } from "./tankopediaPersistent";

export type PlayerCountPeriod = keyof Samples;

export type PerformanceSort = DirectedSort<PerformanceStatName>;

export interface Performance {
  player_count_period: PlayerCountPeriod;
  sorting: PerformanceSort;
}

export const Performance = new Soapstone<Performance>({
  player_count_period: "d_30",
  sorting: {
    by: "players",
    direction: SortDirection.Descending,
  },
});
