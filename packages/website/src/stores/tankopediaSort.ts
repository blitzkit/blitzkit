import { Soapstone } from "soapstone";
import type { RenderedCharacteristicName } from "../types/characteristics";
import type { DirectedSort } from "../types/directedSort";
import { SortDirection } from "./tankopediaPersistent";

export type TankSort = DirectedSort<RenderedCharacteristicName>;

export const TankSort = new Soapstone<TankSort>({
  by: null,
  direction: SortDirection.Descending,
});
