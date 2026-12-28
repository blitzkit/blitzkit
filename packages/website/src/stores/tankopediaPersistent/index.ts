import { Soapstone } from "soapstone";
import { Graphics } from "../../types/graphics";
import type { RecentTank } from "../../types/recentTank";
import { TANKOPEDIA_PERSISTENCE, TankopediaHighlightMode } from "./constants";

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
  graphics: Graphics;
}

export const TankopediaPersistent = new Soapstone<TankopediaPersistent>(
  {
    hideTankModelUnderArmor: false,
    wireframe: false,
    opaque: false,
    highlightMode: TankopediaHighlightMode.Classic,
    invertedHighlight: false,
    recentTanks: [],
    graphics: Graphics.High,
  },
  TANKOPEDIA_PERSISTENCE,
);
