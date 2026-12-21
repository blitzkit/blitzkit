import { ContactShadows } from "@react-three/drei";
import { TANKOPEDIA_SANDBOX_TAB_CONFIGS } from "../../config/tankopediaSandboxTabConfigs";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { TankopediaGraphics } from "../../stores/tankopediaPersistent/constants";

/**
 * drei's ContactShadows, but only redrawn when the scene changes instead of
 * every frame. drei resets its frame count on every render, so re-rendering
 * with frames={1} draws it once more.
 */
export function TankopediaContactShadows() {
  const graphics = TankopediaPersistent.use((state) => state.graphics);
  const tab = Tankopedia.use((state) => state.loaders.tab.loaded);

  if (graphics === TankopediaGraphics.Low) return null;

  return (
    <ContactShadows
      {...TANKOPEDIA_SANDBOX_TAB_CONFIGS[tab].contactShadow}
      frames={1}
    />
  );
}
