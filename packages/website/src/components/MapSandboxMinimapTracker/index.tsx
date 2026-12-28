import { useFrame, useThree } from "@react-three/fiber";
import type { RefObject } from "react";
import { MAP_MINIMAP_EXTENT } from "../../config/maps";
import type { OrbitRig } from "../../core/three/orbitRig";

function minimapPosition(coordinate: number) {
  return `${50 * (1 + coordinate / MAP_MINIMAP_EXTENT)}%`;
}

interface MapSandboxMinimapTrackerProps {
  minimap: RefObject<HTMLDivElement | null>;
}

export function MapSandboxMinimapTracker({
  minimap,
}: MapSandboxMinimapTrackerProps) {
  const rig = useThree((state) => state.controls) as OrbitRig | null;

  useFrame(() => {
    if (rig === null || minimap.current === null) return;

    const orbit = rig.displayed;
    const reach = orbit.r * Math.sin(orbit.angles.phi);
    const cameraX = orbit.center.x + reach * Math.sin(orbit.angles.theta);
    const cameraZ = orbit.center.z + reach * Math.cos(orbit.angles.theta);

    minimap.current.style.setProperty(
      "--pivot-x",
      minimapPosition(orbit.center.x),
    );
    minimap.current.style.setProperty(
      "--pivot-y",
      minimapPosition(orbit.center.z),
    );
    minimap.current.style.setProperty("--camera-x", minimapPosition(cameraX));
    minimap.current.style.setProperty("--camera-y", minimapPosition(cameraZ));
    minimap.current.style.setProperty(
      "--camera-angle",
      `${-orbit.angles.theta}rad`,
    );
  });

  return null;
}
