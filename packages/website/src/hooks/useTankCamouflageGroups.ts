import {
  camouflageShopGroups,
  LOOK_CAMOUFLAGE_SLOTS,
  type ShopCamouflage,
} from "@blitzkit/core";
import { CamouflageVisualType, type TankDefinition } from "@blitzkit/protos";
import { uniqBy } from "lodash-es";
import { useMemo } from "react";
import { api } from "../api/dynamic";
import { filterCamouflageGroups } from "../tankopedia/filterCamouflageGroups";
import { useCamouflageName } from "./useCamouflageName";

const camouflageDefinitions = await api.camouflages();
const tankDefinitions = await api.tanks();

// skins only build for their own tank, while every tank the shop offers an
// attachment to gets a placement for it
function canShow(
  { camouflage, visualType }: ShopCamouflage,
  tank: TankDefinition,
) {
  if (camouflage.attachment === true) return true;

  switch (visualType) {
    case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK:
      return true;

    case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN:
    case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_CUSTOM_ENTITY:
      return camouflage.tank_id === tank.id;

    default:
      throw new Error(`Unknown camouflage visual type ${visualType}`);
  }
}

// The shop's groups for a tank, with only what its model can show
export function useTankCamouflageGroups(tankId: number) {
  const camouflageName = useCamouflageName();

  const groups = useMemo(() => {
    const tank = tankDefinitions.tanks[tankId];
    const shopGroups = camouflageShopGroups(
      camouflageDefinitions,
      tank,
      LOOK_CAMOUFLAGE_SLOTS,
    );

    // numbered variants of one skin share its name, and one stands in for them
    // all
    function identity({ camouflage, visualType }: ShopCamouflage) {
      return visualType === CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN
        ? camouflageName(camouflage)
        : camouflage.id;
    }

    return filterCamouflageGroups(shopGroups, (item) =>
      canShow(item, tank),
    ).map(({ group, camouflages }) => ({
      group,
      camouflages: uniqBy(camouflages, identity),
    }));
  }, [tankId, camouflageName]);

  return groups;
}
