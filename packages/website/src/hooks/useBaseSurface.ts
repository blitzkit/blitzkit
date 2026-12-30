import { useLayoutEffect, useState } from "react";
import type { Object3D } from "three";
import { createBaseSurface } from "../core/maps/baseCircle";
import type { BaseSurface } from "../types/baseSurface";

// Null until the map is in the scene, where rays can be cast at it. Has to be
// called before anything detaches the scenery from the map.
export function useBaseSurface(map: Object3D) {
  const [surface, setSurface] = useState<BaseSurface | null>(null);

  useLayoutEffect(() => {
    map.updateWorldMatrix(true, true);

    const created = createBaseSurface(map);

    setSurface(() => created);
  }, [map]);

  return surface;
}
