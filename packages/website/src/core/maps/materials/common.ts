import {
  NoColorSpace,
  Vector3,
  type MeshPhysicalMaterial,
  type ColorSpace,
  type MeshStandardMaterial,
  type Texture,
} from "three";
import { MAP_TEXTURE_ANISOTROPY } from "../../../config/maps";
import { TEXTURE_SLOTS, type TextureRole, type TextureSlot } from "../extras";
import { releaseImage } from "./releaseImage";

export const mapTime = { value: 0 };
// 0 leaves the fog out, 1 draws it as the game does
export const mapFogStrength = { value: 1 };
export const SHADOW_COLOR = new Vector3(0.7109, 0.8169, 1);
export const SUN_DIRECTION = new Vector3(0.5, 0.5, 0.707);

const SLOT_PROPERTIES = {
  baseColor: "map",
  occlusion: "aoMap",
  emissive: "emissiveMap",
  normal: "normalMap",
  metallicRoughness: "metalnessMap",
  clearcoat: "clearcoatMap",
  clearcoatRoughness: "clearcoatRoughnessMap",
} as const satisfies Record<TextureSlot, keyof MeshPhysicalMaterial>;

export function raw(
  texture: Texture | null,
  colorSpace: ColorSpace = NoColorSpace,
) {
  if (!texture) return texture;

  texture.colorSpace = colorSpace;
  texture.anisotropy = MAP_TEXTURE_ANISOTROPY;
  texture.needsUpdate = true;
  releaseImage(texture);

  return texture;
}

export function slotTexture(
  source: MeshStandardMaterial,
  role: TextureRole,
  colorSpace?: ColorSpace,
) {
  return raw(
    (source as MeshPhysicalMaterial)[SLOT_PROPERTIES[TEXTURE_SLOTS[role]]] ??
      null,
    colorSpace,
  );
}
