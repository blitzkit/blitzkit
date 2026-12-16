import { ContactShadows } from "@react-three/drei";
import { CONTACT_SHADOW } from "../../config/lighting";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import {
  TankopediaDisplay,
  TankopediaGraphics,
} from "../../stores/tankopediaPersistent/constants";

/**
 * drei's ContactShadows, but only redrawn when the scene changes instead of
 * every frame. drei resets its frame count on every render, so re-rendering
 * with frames={1} draws it once more.
 */
export function TankopediaContactShadows() {
  const display = Tankopedia.use((state) => state.loaders.display.loaded);
  const graphics = TankopediaPersistent.use((state) => state.graphics);

  if (
    display === TankopediaDisplay.StaticArmor ||
    graphics === TankopediaGraphics.Low
  ) {
    return null;
  }

  return <ContactShadows {...CONTACT_SHADOW} frames={1} />;
}
