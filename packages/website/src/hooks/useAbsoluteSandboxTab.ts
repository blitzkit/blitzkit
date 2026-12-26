import { Tankopedia } from "../stores/tankopedia";
import type { TankopediaSandboxTab } from "../stores/tankopediaPersistent/constants";

/** True iff both the loaded and the requested tab are `tab` */
export function useAbsoluteSandboxTab(tab: TankopediaSandboxTab) {
  return Tankopedia.use(
    (state) =>
      state.loaders.tab.loaded === tab && state.loaders.tab.requested === tab,
  );
}
