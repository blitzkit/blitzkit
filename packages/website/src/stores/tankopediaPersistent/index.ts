import { Soapstone } from "soapstone";
import { TankopediaGraphics } from "./constants";

export enum SortDirection {
  Ascending = "ascending",
  Descending = "descending",
}

export interface TankopediaPersistent {
  wireframe: boolean;
  opaque: boolean;
  advancedHighlighting: boolean;
  greenPenetration: boolean;
  showSpacedArmor: boolean;
  showExternalModules: boolean;
  showPrimaryArmor: boolean;
  recentlyViewed: number[];
  hideTankModelUnderArmor: boolean;
  graphics: TankopediaGraphics;
}

export const TankopediaPersistent = new Soapstone<TankopediaPersistent>(
  {
    hideTankModelUnderArmor: false,
    wireframe: false,
    opaque: false,
    advancedHighlighting: false,
    greenPenetration: false,
    showSpacedArmor: true,
    showExternalModules: true,
    showPrimaryArmor: true,
    recentlyViewed: [],
    graphics: TankopediaGraphics.High,
  },
  "tankopedia-5",
);
