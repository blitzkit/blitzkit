import { Tankopedia } from "../stores/tankopedia";
import { CamouflageDrawerTab } from "./camouflageDrawerTab";

export function takeOffCamouflage(tab: CamouflageDrawerTab) {
  Tankopedia.mutate((draft) => {
    switch (tab) {
      case CamouflageDrawerTab.Camouflages: {
        draft.loaders.camouflage.requested = undefined;
        draft.loaders.skin.requested = undefined;

        break;
      }

      case CamouflageDrawerTab.Attachments: {
        draft.loaders.attachment.requested = undefined;

        break;
      }
    }
  });
}
