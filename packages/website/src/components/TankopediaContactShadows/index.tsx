import { ContactShadows } from "@react-three/drei";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaDisplay } from "../../stores/tankopediaPersistent/constants";

/**
 * drei's ContactShadows, but only redrawn when the scene changes instead of
 * every frame. drei resets its frame count on every render, so re-rendering
 * with frames={1} draws it once more.
 */
export function TankopediaContactShadows() {
  const display = Tankopedia.use((state) => state.loaders.display.loaded);

  if (display === TankopediaDisplay.StaticArmor) return null;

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
