import { SteamProvider } from "../abstractions/steamProvider";
import {
  WOTB_STEAM_APP,
  WOTB_STEAM_DEPOT,
  WOTB_STEAM_MANIFESTS,
} from "../config/wotbClients";

export const wotbSteam = new SteamProvider(
  WOTB_STEAM_APP,
  WOTB_STEAM_DEPOT,
  WOTB_STEAM_MANIFESTS,
);
