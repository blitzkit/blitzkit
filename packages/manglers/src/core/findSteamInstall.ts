import { parse } from "kvparser";
import { SteamAppState } from "../config/steam";
import type { SteamAppManifest } from "../types/steamAppManifest";

// The folder of an app in a Steam library, or null unless exactly this manifest
// of the depot is installed
export async function findSteamInstall(
  library: string,
  app: number,
  depot: number,
  manifest: string,
) {
  const apps = `${library}/steamapps`;
  const file = Bun.file(`${apps}/appmanifest_${app}.acf`);

  if (!(await file.exists())) return null;

  const text = await file.text();
  const { AppState } = parse(text) as SteamAppManifest;

  if (Number(AppState.StateFlags) !== SteamAppState.FullyInstalled) return null;
  if (AppState.InstalledDepots?.[depot]?.manifest !== manifest) return null;

  return `${apps}/common/${AppState.installdir}`;
}
