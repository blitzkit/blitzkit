import {
  SPLASH_ARMOR_FACTOR,
  SPLASH_DAMAGE_FACTOR,
} from "../config/splashDamage";

// The damage a high explosive shell deals without penetrating. Mirrored in
// PrimaryArmorSceneComponent's fragment shader
export function splashDamage(
  damage: number,
  explosionRadius: number,
  distance: number,
  thickness: number,
) {
  // A custom shell can have no radius, which must not divide 0 by 0
  const falloff = distance > 0 ? distance / explosionRadius : 0;

  return Math.max(
    0,
    SPLASH_DAMAGE_FACTOR * damage * (1 - falloff) -
      SPLASH_ARMOR_FACTOR * thickness,
  );
}
