import {
  CamouflageKind,
  CamouflageVisualType,
  type Camouflage,
  type CamouflageDefinitions,
  type TankDefinition,
} from "@blitzkit/protos";
import {
  CamouflageSlot,
  resolveCamouflageFashion,
  type CamouflageFashion,
} from "./camouflageFashion";
import { matchesVehicleFilter } from "./vehicleFilter";

// the keys of camoSort_configuration.yaml, in the game's enum order, which is
// also the priority it falls back to without that file
export enum CamouflageShopState {
  Other = "other",
  UnlockByPrem = "unlockByPrem",
  UnlockFromClan = "unlockFromClan",
  UnlockByQuest = "unlockByQuest",
  UnlockFromStory = "unlockFromStory",
  UnlockFromBundle = "unlockFromBundle",
  HasCertificatesForUnlock = "hasCertificatesFoUnlock",
  UnlockByCredits = "unlockByCredits",
  UnlockByGold = "unlockByGold",
  InstallOrReplaceCamo = "installOrReplaceCamo",
  UninstallCamo = "uninstallCamo",
}

const SHOP_STATES = Object.values(CamouflageShopState);

// the appearance panel's tabs between them hold every camouflage that changes
// the tank's look: the universal tab takes every seasonal one, and the custom
// set tab the attachments
export const LOOK_CAMOUFLAGE_SLOTS = [
  CamouflageKind.CAMOUFLAGE_KIND_UNIVERSAL,
  CamouflageKind.CAMOUFLAGE_KIND_CUSTOMIZATION,
];

export enum CamouflageSwatchKind {
  Icon,
  Texture,
}

export interface CamouflageIconSwatch {
  kind: CamouflageSwatchKind.Icon;
  icon: string;
}

export interface CamouflageTextureSwatch {
  kind: CamouflageSwatchKind.Texture;
  texture: string;
  // Sprite::SetIgnoreAlpha, for a texture whose alpha masks the animation
  ignoreAlpha: boolean;
}

export type CamouflageSwatch = CamouflageIconSwatch | CamouflageTextureSwatch;

export interface ShopCamouflage {
  camouflage: Camouflage;
  visualType: CamouflageVisualType;
  swatch: CamouflageSwatch;
}

export interface ShopCamouflageGroup {
  group: string;
  camouflages: ShopCamouflage[];
}

/**
 * CamouflagesAccountModelImpl::GetStateByUnlock for an account that owns and
 * has installed nothing. The game reads how a camouflage unlocks from the
 * server, which camouflages.xml mirrors.
 */
export function camouflageShopState(camouflage: Camouflage) {
  // TODO: port certificates and coupons, which the account holds
  if (camouflage.unlock_shop_bundle) {
    return CamouflageShopState.UnlockFromBundle;
  }

  if (camouflage.unlock_quest) return CamouflageShopState.UnlockByQuest;

  if (camouflage.unlock_premium) return CamouflageShopState.UnlockByPrem;

  if (camouflage.unlock_clan_level !== undefined) {
    return CamouflageShopState.UnlockFromClan;
  }

  if (camouflage.unlock_event_stages !== undefined) {
    return CamouflageShopState.UnlockFromStory;
  }

  // TODO: port unlock prices, whose first resource picks unlockByGold or
  // unlockByCredits for a cost category
  return CamouflageShopState.Other;
}

// CamouflagesShopController::CalculatePriorityCamoByState
export function camouflageShopPriority(
  definitions: CamouflageDefinitions,
  state: CamouflageShopState,
) {
  if (state in definitions.sort_priorities) {
    return definitions.sort_priorities[state];
  }

  return SHOP_STATES.indexOf(state);
}

// CamoStorageImpl::PerformRequest's kind check: the universal tab takes every
// seasonal camouflage, and nothing checks the universal bit itself
function isInSlot(camouflage: Camouflage, slot: CamouflageKind) {
  switch (slot) {
    case CamouflageKind.CAMOUFLAGE_KIND_UNIVERSAL:
      return (
        camouflage.kinds.includes(CamouflageKind.CAMOUFLAGE_KIND_WINTER) ||
        camouflage.kinds.includes(CamouflageKind.CAMOUFLAGE_KIND_SUMMER) ||
        camouflage.kinds.includes(CamouflageKind.CAMOUFLAGE_KIND_DESERT)
      );

    case CamouflageKind.CAMOUFLAGE_KIND_WINTER:
    case CamouflageKind.CAMOUFLAGE_KIND_SUMMER:
    case CamouflageKind.CAMOUFLAGE_KIND_DESERT:
    case CamouflageKind.CAMOUFLAGE_KIND_CUSTOMIZATION:
    case CamouflageKind.CAMOUFLAGE_KIND_VOICEOVER:
      return camouflage.kinds.includes(slot);
  }

  throw new Error(`Unknown camouflage slot ${slot}`);
}

/**
 * CamoDataProvider::ObtainCamouflageTexture: the camouflage's own icon, else
 * CacheSprite's sprite of its hull texture, whole and untinted, opaque when
 * the animation masks with its alpha
 */
function camouflageSwatch(camouflage: Camouflage, fashion: CamouflageFashion) {
  if (camouflage.icon !== undefined && camouflage.icon !== "") {
    return {
      kind: CamouflageSwatchKind.Icon,
      icon: camouflage.icon,
    } satisfies CamouflageIconSwatch;
  }

  return {
    kind: CamouflageSwatchKind.Texture,
    texture: fashion.decalTextures[CamouflageSlot.Hull],
    ignoreAlpha: fashion.animation.aniMask,
  } satisfies CamouflageTextureSwatch;
}

/**
 * CamouflagesManagerImpl::GetCamouflages for some tabs: the tank's
 * camouflages by group, rarest first, each sorted by its shop state's
 * priority, then by id, both descending
 */
export function camouflageShopGroups(
  definitions: CamouflageDefinitions,
  tank: TankDefinition,
  slots: CamouflageKind[],
) {
  const groups = new Map<string, ShopCamouflage[]>();
  const priorities = new Map<number, number>();

  // TODO: port hiding camouflages the account can't obtain, which the server
  // decides
  for (const camouflage of Object.values(definitions.camouflages)) {
    if (
      !slots.some((slot) => isInSlot(camouflage, slot)) ||
      !matchesVehicleFilter(camouflage.vehicle_filter!, tank)
    ) {
      continue;
    }

    const fashion = resolveCamouflageFashion(
      camouflage,
      tank.nation,
      tank.dev_name,
    );
    const { visualType } = fashion;

    switch (visualType) {
      case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_DECAL_MASK: {
        // TODO: port what the game paints without a hull texture
        if (fashion.decalTextures[CamouflageSlot.Hull] === "") continue;

        break;
      }

      case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_SKIN:
      case CamouflageVisualType.CAMOUFLAGE_VISUAL_TYPE_CUSTOM_ENTITY: {
        break;
      }

      default: {
        throw new Error(`Unknown camouflage visual type ${visualType}`);
      }
    }

    const swatch = camouflageSwatch(camouflage, fashion);

    if (!groups.has(camouflage.group)) groups.set(camouflage.group, []);

    groups.get(camouflage.group)!.push({ camouflage, visualType, swatch });
    priorities.set(
      camouflage.id,
      camouflageShopPriority(definitions, camouflageShopState(camouflage)),
    );
  }

  return [...groups]
    .map(([group, camouflages]) => ({
      group,
      camouflages: camouflages.sort(
        (a, b) =>
          priorities.get(b.camouflage.id)! - priorities.get(a.camouflage.id)! ||
          b.camouflage.id - a.camouflage.id,
      ),
    }))
    .sort(
      (a, b) =>
        definitions.groups[b.group].rarity - definitions.groups[a.group].rarity,
    ) satisfies ShopCamouflageGroup[];
}
