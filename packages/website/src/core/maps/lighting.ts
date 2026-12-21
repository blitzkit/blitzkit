import { Vector3 } from "three";
import {
  DEFAULT_MAP_EXTENT,
  MAP_DEFAULT_SUN_DIRECTION,
  MAP_SHADOW_EXTENT_SCALE,
  MAP_SUN_DISTANCE_SCALE,
} from "../../config/maps";
import type { MapSceneExtras } from "./extras";

export function mapLighting(info: MapSceneExtras) {
  const [minX, minY, , maxX, maxY] = info.mapBounds ?? [
    -DEFAULT_MAP_EXTENT,
    -DEFAULT_MAP_EXTENT,
    0,
    DEFAULT_MAP_EXTENT,
    DEFAULT_MAP_EXTENT,
  ];
  const extent = Math.max(
    Math.abs(minX),
    Math.abs(minY),
    Math.abs(maxX),
    Math.abs(maxY),
  );
  const [sunX, sunY, sunZ] = info.sunDirection ?? MAP_DEFAULT_SUN_DIRECTION;
  const sunPosition = new Vector3(sunX, sunZ, -sunY)
    .normalize()
    .multiplyScalar(extent * MAP_SUN_DISTANCE_SCALE);
  const shadowExtent = extent * MAP_SHADOW_EXTENT_SCALE;

  return {
    extent,
    sunDirection: [sunX, sunY, sunZ] as [number, number, number],
    sunPosition,
    shadowExtent,
  };
}
