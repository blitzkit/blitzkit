import type { ModelDefinition } from "@blitzkit/protos";

// Overall height in meters, from the hull and turret bounding boxes
export function tankHeight(model: ModelDefinition, turretId: number) {
  const hullBounds = model.bounding_box!;
  const turretBounds = model.turrets[turretId].bounding_box!;
  const hullMin = Math.min(hullBounds.min!.z, hullBounds.max!.z);
  const hullMax = Math.max(hullBounds.min!.z, hullBounds.max!.z);
  const turretMin = turretBounds.min!.z;
  const turretMax = turretBounds.max!.z;

  if (turretMin === 0 && turretMax === 0) return hullMax - hullMin;

  const offset = model.turret_origin!.z;
  const min = Math.min(hullMin, offset + turretMin, offset + turretMax);
  const max = Math.max(hullMax, offset + turretMin, offset + turretMax);

  return max - min;
}
