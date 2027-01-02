// steamapps/appmanifest_{app}.acf in a Steam library

export interface SteamAppManifest {
  AppState: {
    appid: string;
    name: string;
    installdir: string;
    // A bit field of SteamAppState
    StateFlags: string;
    buildid: string;
    // By depot ID
    InstalledDepots?: Record<string, { manifest: string; size: string }>;
  };
}
