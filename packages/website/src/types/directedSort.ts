import type { SortDirection } from "../stores/tankopediaPersistent";

export interface DirectedSort<By> {
  by: By | null;
  direction: SortDirection;
}
