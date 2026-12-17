import { Soapstone } from "soapstone";
import type { RenderedCharacteristicName } from "../types/characteristics";
import type { DirectedSort } from "../types/directedSort";
import { SortDirection } from "./tankopediaPersistent";

export interface TankSort extends DirectedSort<RenderedCharacteristicName> {
  shellSlot: number;
}

export const TankSort = new Soapstone<TankSort>({
  by: null,
  direction: SortDirection.Descending,
  shellSlot: 0,
});
