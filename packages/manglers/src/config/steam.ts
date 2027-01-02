// EAppState. An install that is updating or damaged has other flags too
export enum SteamAppState {
  Uninstalled = 0b0000001,
  UpdateRequired = 0b0000010,
  FullyInstalled = 0b0000100,
}
