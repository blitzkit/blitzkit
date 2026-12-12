import { ContactShadows } from "@react-three/drei";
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

  return (
    <ContactShadows
      frames={1}
      width={1.5}
      height={1.5}
      near={0}
      far={1}
      opacity={2 ** 1}
      blur={2 ** 1}
      resolution={2 ** 6}
    />
  );
}
