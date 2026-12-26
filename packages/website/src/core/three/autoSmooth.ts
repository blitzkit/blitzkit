import { MathUtils, type BufferGeometry } from "three";
import { toCreasedNormals } from "three-stdlib";
import { TANK_ARMOR_EDGE_ANGLE } from "../../config/tankArmor";

const creaseAngle = MathUtils.degToRad(TANK_ARMOR_EDGE_ANGLE);
const smoothed = new WeakMap<BufferGeometry, BufferGeometry>();

export function autoSmooth(geometry: BufferGeometry) {
  if (!smoothed.has(geometry)) {
    smoothed.set(geometry, toCreasedNormals(geometry, creaseAngle));
  }

  return smoothed.get(geometry)!;
}
