// An item of base stuff, the game's full item list, typed after every item the
// game served on 2026-12-06. Fields every item has are required. A few flags
// arrive as the strings "true" and "false" and stay that way

// Amounts keyed by currency item name, like gold, credits or avatars_splinters
export type StuffPrices = Record<string, number>;

// Script the game runs for each of the item's actions
export interface StuffCode {
  default: string;
  use?: string;
  combine?: string;
  disassemble?: string;
  exchange?: string;
}

// The client's ArtefactType, the values of StuffInfo.type
export enum StuffType {
  Resource = "resource",
  CertificateVictoryMultiplier = "certificate_victory_multiplier",
  StuffPart = "stuff_part",
  CertificatePremium = "certificate_premium",
  CertificateVehicle = "certificate_vehicle",
  CertificateSlot = "certificate_slot",
  CertificateGold = "certificate_gold",
  CertificateFreeXP = "certificate_freeXP",
  TournamentTicket = "tournament_ticket",
  ProxyCurrency = "proxy_currency",
  Booster = "booster",
  Chest = "chest",
  CamoUnlock = "camo_unlock",
  PlayerAvatar = "player_avatar",
  Coupon = "coupon",
  HangarCustomization = "hangar_customization",
  Subscription = "subscription",
  PiggyBank = "piggy_bank",
  ProfileBackground = "profile_background",
  QuestActivator = "quest_activator",
  License = "license",
  ReactionsPack = "reactions_pack",
  Decoration = "decoration",
  Roulette = "roulette",
  RatingSeasonAwards = "rating_season_awards",
  ChristmasTreeToy = "christmas_tree_toy",
  TankLicense = "tank_license",
  HangarEntity = "hangar_entity",
  RewardsSelector = "rewards_selector",
}

// TODO: investigate this object to reveal more info on BlitzKit
export interface StuffInfo {
  // Same as the item's key in base stuff
  id: string;
  name: string;
  // Missing on a few old items; one is an empty string
  type?: string;
  // The item it's built on, usually the same as type
  prototype?: string;
  // Always false
  purePrototype: boolean;
  // Storage tab: certificates, other, chests or avatars
  tabId?: string;
  // common, rare, unique (shown as Epic) or legendary
  grade?: string;
  hideGrade?: boolean;
  tags?: string[];
  code?: StuffCode;
  // Only ever "Stuff"
  script?: string;

  // Keys into the game strings
  titleString?: string;
  descriptionString?: string;
  featuresString?: string;
  // Space separated
  obtainingMethods?: string;

  // Storage tile images; avatars and backgrounds keep their full images in
  // their params
  iconUrl?: string;
  iconUrlGfx2?: string;
  // Name of an image bundled with the client
  icon?: string;

  // Gold the item is worth, as a number in a string
  goldValue?: string;
  buyPrices?: StuffPrices;
  // What selling breaks it down into
  sellPrices?: StuffPrices;
  extractPrices?: StuffPrices;
  // What a duplicate of a singleton turns into
  singletonCompensation?: StuffPrices;
  isSingleton?: boolean;

  // Game string keys of the storage buttons; each one's presence enables its
  // action
  browsable?: string;
  combineable?: string;
  convertible?: string;
  installable?: string;
  openable?: string;
  preview?: string;
  useable?: string;

  visibleInStorage?: boolean;
  visibleInShop?: boolean;
  showInShop?: boolean;
  // "true" or "false"
  visibleInBattleResults?: string;
  exported?: boolean;
  reportExtraction?: boolean;
  tankClubNotification?: boolean;
  // Only ever "true"
  deprecated?: string;

  // Seconds
  lifetime?: number;
  cooldown?: number;
  isAutoExecuted?: boolean;
  freeExecutionsLimit?: number;
  minorExecutionsLimit?: number;
  paidExecutionsLimit?: number;
  priority?: number;
  dailyBonusChestSlot?: number;
  // "DD.MM.YYYY HH:mm"
  startTime?: string;
  finishTime?: string;
}

// Settings of the components an item is built from, keyed like
// "player_avatar.image.gfx2". Params are unknown until cast to the interface of
// the item's type; only the types and fields BlitzKit reads have one

export interface PlayerAvatarParams {
  // URLs, except one bundled client image path
  "player_avatar.image.gfx"?: string;
  "player_avatar.image.gfx2"?: string;
  // progress, event, special, premium or other, case varying; missing on the
  // timed ones
  "player_avatar.avatarCategory"?: string;
  // A number in a string, shared by the tiers of most chains; missing on the
  // timed ones
  "player_avatar.avatarPriority"?: string;
  // "true" or "false"; hidden avatars stay out of the avatar screen
  "player_avatar.invisibleInAvatars"?: string;
  // Names of the neighboring tiers of a progressive avatar. Some links only
  // point one way, or point at the wrong item, and the game repairs them
  "chain.prev"?: string;
  "chain.next"?: string;
}

export interface ProfileBackgroundParams {
  // The crop shown after battles
  "profile_background.background.gfx"?: string;
  "profile_background.background.gfx2"?: string;
  // The whole background shown on a profile; empty when there's none
  "profile_background.backgroundFullScreen.gfx"?: string;
  "profile_background.backgroundFullScreen.gfx2"?: string;
}

// The known shapes are listed for reference; the union is still unknown, so
// reading a field takes a cast to one of them
export type StuffParams =
  PlayerAvatarParams | ProfileBackgroundParams | unknown;

export type BaseStuff = Record<string, [StuffInfo, StuffParams]>;
