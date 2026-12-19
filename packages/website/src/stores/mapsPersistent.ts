import { Soapstone } from "soapstone";

export interface MapsPersistent {
  recentlyViewed: number[];
}

export const MapsPersistent = new Soapstone<MapsPersistent>(
  { recentlyViewed: [] },
  "maps-1",
);
