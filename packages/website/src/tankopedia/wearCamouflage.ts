import type { ShopCamouflage } from "@blitzkit/core";
import { CamouflageVisualType } from "@blitzkit/protos";
import { Tankopedia } from "../stores/tankopedia";

// a tank wears one camouflage or skin, and an attachment over either
export function wearCamouflage({ camouflage, visualType }: ShopCamouflage) {
  Tankopedia.mutate((draft) => {
    if (camouflage.attachment === true) {
      draft.loaders.attachment.requested = camouflage.id;

      return;
    }

    switch (visualType) {
      case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK: {
        draft.loaders.camouflage.requested = camouflage.id;
        draft.loaders.skin.requested = undefined;

        break;
      }

      case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN:
      case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_CUSTOM_ENTITY: {
        draft.loaders.camouflage.requested = undefined;
        draft.loaders.skin.requested = camouflage.id;

        break;
      }

      default: {
        throw new Error(`Unknown camouflage visual type ${visualType}`);
      }
    }
  });
}
