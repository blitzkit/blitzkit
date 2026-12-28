import { Soapstone } from "soapstone";
import type { MapStroke } from "../types/mapStroke";

export interface MapsPersistent {
  recentlyViewed: number[];
  // The finished strokes on each map, by its ID
  drawings: Record<number, MapStroke[]>;
}

export const MapsPersistent = new Soapstone<MapsPersistent>(
  { recentlyViewed: [], drawings: {} },
  "maps-1",
);
