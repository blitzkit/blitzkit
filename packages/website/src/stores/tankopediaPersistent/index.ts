import { Soapstone } from "soapstone";
import type { RecentTank } from "../../types/recentTank";
import {
  TANKOPEDIA_PERSISTENCE,
  TankopediaGraphics,
  TankopediaHighlightMode,
} from "./constants";

export enum SortDirection {
  Ascending = "ascending",
  Descending = "descending",
}

export interface TankopediaPersistent {
  wireframe: boolean;
  opaque: boolean;
  highlightMode: TankopediaHighlightMode;
  invertedHighlight: boolean;
  recentTanks: RecentTank[];
  hideTankModelUnderArmor: boolean;
  graphics: TankopediaGraphics;
}

export const TankopediaPersistent = new Soapstone<TankopediaPersistent>(
  {
    hideTankModelUnderArmor: false,
    wireframe: false,
    opaque: false,
    highlightMode: TankopediaHighlightMode.Classic,
    invertedHighlight: false,
    recentTanks: [],
    graphics: TankopediaGraphics.High,
  },
  TANKOPEDIA_PERSISTENCE,
);
