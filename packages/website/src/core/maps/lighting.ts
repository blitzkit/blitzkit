import { Box3, Matrix4, Object3D, Vector3 } from "three";
import { DEFAULT_MAP_EXTENT, MAP_SUN_DISTANCE_SCALE } from "../../config/maps";
import type { MapSceneExtras } from "./extras";

const ORIGIN = new Vector3();

// What the sun sees of the map, so no shadow resolution goes to waste
function fitShadows(mapBounds: number[], sunPosition: Vector3) {
  const [minX, minY, minZ, maxX, maxY, maxZ] = mapBounds;
  // The map's y axis points along the scene's negative z
  const min = new Vector3(minX, minZ, -maxY);
  const max = new Vector3(maxX, maxZ, -minY);
  const sceneToSun = new Matrix4()
    .lookAt(sunPosition, ORIGIN, Object3D.DEFAULT_UP)
    .invert();

  return new Box3(min, max).applyMatrix4(sceneToSun);
}

export function mapLighting(info: MapSceneExtras) {
  const mapBounds = info.mapBounds ?? [
    -DEFAULT_MAP_EXTENT,
    -DEFAULT_MAP_EXTENT,
    0,
    DEFAULT_MAP_EXTENT,
    DEFAULT_MAP_EXTENT,
    0,
  ];
  const [minX, minY, , maxX, maxY] = mapBounds;
  const extent = Math.max(
    Math.abs(minX),
    Math.abs(minY),
    Math.abs(maxX),
    Math.abs(maxY),
  );
  const [sunX, sunY, sunZ] = info.sunDirection!;
  const sunPosition = new Vector3(sunX, sunZ, -sunY)
    .normalize()
    .multiplyScalar(extent * MAP_SUN_DISTANCE_SCALE);

  return {
    extent,
    sunDirection: [sunX, sunY, sunZ] as [number, number, number],
    sunPosition,
    shadowBounds: fitShadows(mapBounds, sunPosition),
    // Only PBR materials are lit by it. The others only take its shadows.
    sun: info.sun!,
  };
}
