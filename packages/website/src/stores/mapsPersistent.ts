import { Soapstone } from "soapstone";
import type { MapSketches } from "../types/mapSketches";

export interface MapsPersistent {
  recentlyViewed: number[];
  // By the map's ID, only for maps that have been drawn on
  sketches: Record<number, MapSketches>;
}

export const MapsPersistent = new Soapstone<MapsPersistent>(
  { recentlyViewed: [], sketches: {} },
  "maps-1",
);

const unnumbered = Object.values(MapsPersistent.state.sketches).some(
  (sketches) => sketches.list.some((sketch) => !("number" in sketch)),
);

// TODO: remove before release, only numbers the sketches from early development
if (unnumbered) {
  MapsPersistent.mutate((draft) => {
    for (const sketches of Object.values(draft.sketches)) {
      sketches.list.forEach((sketch, index) => {
        sketch.number = index + 1;
      });
    }
  });
}
