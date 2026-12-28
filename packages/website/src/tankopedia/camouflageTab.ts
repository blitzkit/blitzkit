import type { ShopCamouflage } from "@blitzkit/core";
import { CamouflageDrawerTab } from "./camouflageDrawerTab";

// the game's ATTACHMENT slot, the same split the attachment models build by
export function camouflageTab(item: ShopCamouflage) {
  return item.camouflage.attachment === true
    ? CamouflageDrawerTab.Attachments
    : CamouflageDrawerTab.Camouflages;
}
