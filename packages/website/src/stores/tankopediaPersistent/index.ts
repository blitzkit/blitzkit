import { Soapstone } from "soapstone";
import { TankopediaGraphics, TankopediaHighlightMode } from "./constants";

export enum SortDirection {
  Ascending = "ascending",
  Descending = "descending",
}

export interface TankopediaPersistent {
  wireframe: boolean;
  opaque: boolean;
  highlightMode: TankopediaHighlightMode;
  invertedHighlight: boolean;
  recentlyViewed: number[];
  hideTankModelUnderArmor: boolean;
  graphics: TankopediaGraphics;
  rendererDebug: boolean;
}

export const TankopediaPersistent = new Soapstone<TankopediaPersistent>(
  {
    hideTankModelUnderArmor: false,
    wireframe: false,
    opaque: false,
    highlightMode: TankopediaHighlightMode.Classic,
    invertedHighlight: false,
    recentlyViewed: [],
    graphics: TankopediaGraphics.High,
    rendererDebug: false,
  },
  "tankopedia-5",
);
