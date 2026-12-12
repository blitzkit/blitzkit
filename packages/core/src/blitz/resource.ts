import type { AbstractVFS } from "@blitzkit/vfs";
import type { StuffInfo } from "./baseStuff";

// A recreation of the client's resources: an amount of a currency or of a
// stuff item, drawn by the Resource widgets
// (UI/Screens/Lobby/Common/Resource/*Binded.yaml).
//
// Ported: the resource types, how price keys map to them, and the icons of the
// currencies and stuff items.
// Left out: the rest of the client's ResourceModel (discount, bonusQuantity,
// localizedQuantity, grade, showGrade) and the icons of the other types. The
// widgets draw the currencies with frames of Gfx/UI/LobbyCommon/CurrencyIconsHuge
// in their style sheet; these use the lobby's own icons of the same currencies.

// The client's ResourceType. The currencies' values are their price keys
export enum ResourceType {
  Vehicle = "vehicle",
  Gold = "gold",
  Unlocks = "unlocks",
  FreeXp = "freeXP",
  EliteXp = "eliteXP",
  Premium = "premium",
  Xp = "xp",
  TankmenXp = "crewXP",
  Credits = "credits",
  Stuff = "stuff",
  Slots = "slots",
  Achievement = "achievement",
  RealCurrency = "realCurrency",
  EquipmentSlots = "equipmentSlots",
  Module = "module",
  Undefined = "undefined",
}

// The price keys the client reads as currencies (0x133b7e0 in 11.4). Every
// other key is the name of a stuff item, even one that spells another type
export const PRICE_RESOURCE_TYPES = new Set([
  ResourceType.Gold,
  ResourceType.Credits,
  ResourceType.FreeXp,
  ResourceType.Premium,
  ResourceType.Xp,
  ResourceType.TankmenXp,
  ResourceType.EliteXp,
  ResourceType.Slots,
]);

export function priceResourceType(key: string) {
  const type = key as ResourceType;

  if (PRICE_RESOURCE_TYPES.has(type)) return type;

  return ResourceType.Stuff;
}

export enum ResourceIconSource {
  Url,
  Sprite,
}

export interface ResourceUrlIcon {
  source: ResourceIconSource.Url;
  url: string;
  urlGfx2?: string;
}

export interface ResourceSpriteIcon {
  source: ResourceIconSource.Sprite;
  // A ~res: path without an extension, a packed texture or an atlas entry
  sprite: string;
}

export type ResourceIcon = ResourceUrlIcon | ResourceSpriteIcon;

// Slots only ship in s and m
const CURRENCY_SPRITES = new Map([
  [ResourceType.Gold, "currency_gold_xl"],
  [ResourceType.Credits, "currency_silver_xl"],
  [ResourceType.FreeXp, "currency_free-xp_xl"],
  [ResourceType.EliteXp, "currency_elite-xp_xl"],
  [ResourceType.Xp, "currency_battle-xp_xl"],
  [ResourceType.TankmenXp, "currency_crew-xp_xl"],
  [ResourceType.Premium, "currency_premium_xl"],
  [ResourceType.Slots, "currency_slot_m"],
]);

// The icon of a price key: a currency, or a stuff item looked up by name
export async function resolveResourceIcon(
  key: string,
  stuff: Map<string, StuffInfo>,
  vfs: AbstractVFS,
) {
  const sprite = CURRENCY_SPRITES.get(key as ResourceType);

  if (sprite !== undefined) {
    return {
      source: ResourceIconSource.Sprite,
      sprite: `~res:/Gfx/Lobby/currency/${sprite}`,
    } satisfies ResourceIcon;
  }

  const info = stuff.get(key);

  if (info === undefined) throw new Error(`Unknown stuff item ${key}`);

  return await resolveStuffIcon(info, vfs);
}

// The widgets show the CDN image whenever iconUrl is set, and fall back to the
// bundled icon only without one. Items with neither show no icon
async function resolveStuffIcon(info: StuffInfo, vfs: AbstractVFS) {
  if (info.iconUrl !== undefined && info.iconUrl !== "") {
    const urlGfx2 = info.iconUrlGfx2 === "" ? undefined : info.iconUrlGfx2;

    return {
      source: ResourceIconSource.Url,
      url: info.iconUrl,
      urlGfx2,
    } satisfies ResourceIcon;
  }

  if (info.icon === undefined || info.icon === "") return null;

  const sprite = await resolveStuffIconSprite(info.icon, vfs);

  return { source: ResourceIconSource.Sprite, sprite } satisfies ResourceIcon;
}

// The client's path for a bundled icon (0x1345190 in 11.4): the shared sprite
// when one exists, like the boosters, otherwise the storage item icon, which
// isn't checked
async function resolveStuffIconSprite(icon: string, vfs: AbstractVFS) {
  const shared = `~res:/Gfx/Shared/${icon}`;

  if (await hasSprite(shared, vfs)) return shared;

  return `~res:/Gfx/UI/StorageItemIcons/${icon}`;
}

const SPRITE_EXTENSIONS = [".packed.webp", ".txt"];

export async function hasSprite(sprite: string, vfs: AbstractVFS) {
  for (const extension of SPRITE_EXTENSIONS) {
    const resolved = await vfs.resolve(`${sprite}${extension}`);

    if (resolved !== null) return true;
  }

  return false;
}
