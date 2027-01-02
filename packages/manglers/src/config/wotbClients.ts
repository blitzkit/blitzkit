export const WOTB_IOS_ARCHIVE = "world-of-tanks-blitz-ios";

export const WOTB_STEAM_APP = 444200;
export const WOTB_STEAM_DEPOT = 444202;

// From smartDlcUrls in Data/regions_publish.yaml
export const WOTB_SMART_DLC_URL = "http://dl-wotblitz-gc.wargaming.net/dlc";

// Steam doesn't list old manifests, these are from https://steamdb.info/depot/444202/manifests/
// TODO: remove once every version has a cook record, the IDs will be looked up from there
export const WOTB_STEAM_MANIFESTS = new Map([
  ["11.14.0", "1270769758242976186"],
  ["11.15.0", "7098320191695703304"],
  ["11.16.0", "3906816121818945969"],
  ["11.16.1", "2067296808585223837"],
  ["11.17.0", "9131599810517858812"],
  ["11.18.0", "5663778941746562607"],
  ["11.19.0", "150934631467426736"],
  ["11.20.0", "4057906366361114765"],
  ["11.21.0", "7369903689024228557"],
]);
