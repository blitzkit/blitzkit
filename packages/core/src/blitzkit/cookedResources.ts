// TODO: port the other cache files the client keeps next to base_stuff in
// DAVAProject/cache/<kind>_<Region>[_<accountId>L].dat. They come in four
// formats, told apart by their first bytes:
//
// - zlib pickle (78 9c): base_stuff, server_config, rank_config
// - raw pickle (80 02): camo_acc, piggy_banks_state, tank_birthday, ...
// - DAVA KeyedArchive ("KA", versions 1, 2 and 0x0102): account_data,
//   dossier, maps_config, ... Byte array values may hold a nested pickle or
//   protobuf
// - headerless protobuf with no known .proto: shop_badges_new, replay, ...
//
// Worth porting:
//
// - server_config (zlib pickle), the economy:
//   - stuffDiff: a patch over base_stuff (new and changed items), so the
//     real catalog is base_stuff with stuffDiff applied
//   - items: server purchase prices per nation, item type and compact
//     descriptor, as [credits, gold]
//   - camouflageCost (price tiers × vehicle tier) and itemUnlocks (camo id →
//     price tier)
//   - consumableCost, provisionCost, itemsSellPrices, sellPriceModifs,
//     optDevSlotsEconomics (equipment slot costs), stuffPackages and
//     stuffPacksPrices (booster packs)
//   - premiumCost, specialPremiumCost, goldPackets (real-money prices per
//     currency), exchangeRate, exchangeRateBlackTicket, freeXPConversion,
//     unlockXPtoGold
//   - setMasteryCost, levelUpMasteryCost, gradeUpSkillCost,
//     avatarSkillsEconomics (crew)
//   - clanLevelDiscounts, clanPointLevels, clanCreationCost, clanRenameCost,
//     clanPointsConvertCoeff, clanSquadXPFactor
//   - gameEventsSlotsConfigs, advertising (ad view rewards), garage_tutorial,
//     updateQuestCost, playerEmblemCost, playerInscriptionCost, hornCost
//   - dailyXPTimes, dailyXPFactor, dailyQuestsTimes, dailyBonusTimes,
//     jubilee factors, startingTimeOfNewDay, startingDayOfNewWeek
//   - enrichmentPermCosts: meaning unknown
// - rank_config (zlib pickle), tank ranks and counters:
//   - counterSettings.counters: the 12 counters (Drummer, Armor, Assist, ...)
//     with title, description and example strings and per-level icons
//   - counterSettings.vehicles: each tank's counter in each of its 3 slots
//   - counterSettings.economics: slot prices and the rank unlocking each slot
//   - counterSettings.counters_view: counter level thresholds → icon set
//   - rankSettings: rank grades, and per vehicle tier the price of every rank
//     and the mastery marks gating them
// - maps_config (KeyedArchive whose protobufConfig is a protobuf): each map
//   with its allowed tiers and two unidentified ints, likely new-player
//   unlock conditions (e.g. 8/400, 1/30)
// - game_modes (raw pickle): battle-type and battle-type-availability per
//   game mode
//
// Public text that pairs with them, no login needed:
//
// - localizations/en.yaml: https://stufficons.wgcdn.co/localizations/en.yaml
// - dynamicContentLocalizations/en.yaml:
//   http://dl-wotblitz-gc.wargaming.net/dlc/localizations/<build>/en.yaml
//   (event camo, voiceover and battle pass names)
//
// The session command ids for server_config, rank_config and maps_config
// are not mapped yet; only base_stuff (312) is fetched headlessly
export enum CookedResource {
  BaseStuff,
}

// The <kind> in the client's cache file names
export const COOKED_RESOURCE_KINDS = new Map([
  [CookedResource.BaseStuff, "base_stuff"],
]);

export function cookedResourcePath(resource: CookedResource) {
  const kind = COOKED_RESOURCE_KINDS.get(resource)!;

  return `../../temp/${kind}.dat`;
}

// The newest matching file in the user's own client cache, so the latest
// region or account logged in wins
async function findClientCacheFile(kind: string) {
  const cacheDir = import.meta.env.CLIENT_CACHE_DIR;

  if (cacheDir === undefined || cacheDir === "") return null;

  const glob = new Bun.Glob(`${kind}_*.dat`);
  let newest: Bun.BunFile | null = null;

  for await (const name of glob.scan(cacheDir)) {
    const file = Bun.file(`${cacheDir}/${name}`);

    if (newest === null || file.lastModified > newest.lastModified) {
      newest = file;
    }
  }

  return newest;
}

// The cooked copy when there is one, otherwise the client cache's. null when
// neither exists, like when cooking couldn't log in
export async function getCookedResource(resource: CookedResource) {
  const kind = COOKED_RESOURCE_KINDS.get(resource)!;
  const cooked = Bun.file(cookedResourcePath(resource));

  if (await cooked.exists()) return await cooked.bytes();

  const cached = await findClientCacheFile(kind);

  if (cached === null) {
    console.warn(
      `No ${kind}: set CLIENT_CACHE_DIR or run scripts/cook-resources.sh`,
    );

    return null;
  }

  return await cached.bytes();
}
