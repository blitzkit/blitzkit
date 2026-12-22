import { MathUtils, Matrix3, type Vector4Tuple } from "three";
import {
  CamouflagePart,
  CamouflageSlot,
  type CamouflageFashion,
  type CamouflageTileTransform,
} from "./camouflageFashion";

export interface TiledDecalLayer {
  // relative to Data/3d/Tanks/Camouflages, without an extension
  colorMap: string;
  normalMap: string;
  rmMap: string;
  tileColor: Vector4Tuple;
}

export interface TiledDecal {
  layers: TiledDecalLayer[];
  // jointToDecalTextureMapping: the layer each CamouflageSlot samples
  mapping: number[];
}

const SLOTS = [
  CamouflageSlot.Hull,
  CamouflageSlot.Turret,
  CamouflageSlot.Mask,
  CamouflageSlot.Gun,
];

/**
 * SCamouflageApplier::SetOrAddTiledDecalMaskParams: the slots' textures, one
 * layer per unique texture and tile color. A slot without a texture keeps
 * layer 0. With PBR, which the game only uses on materials with a
 * `baseColorMap`, the `colorMap`s replace the `texture`s. The game lists the
 * normal and roughness-metallic maps on their own, and a layer past the end of
 * those samples the last one, which is the map its slot names.
 */
export function tiledDecal(fashion: CamouflageFashion, pbr: boolean) {
  const layers: TiledDecalLayer[] = [];
  const mapping = SLOTS.map(() => 0);
  const indices = new Map<string, number>();

  for (const slot of SLOTS) {
    const texture = fashion.decalTextures[slot];

    if (texture === "") continue;

    let colorMap = texture;

    if (pbr && fashion.decalColorMaps[slot] !== "") {
      colorMap = fashion.decalColorMaps[slot];
    }

    const key = `${colorMap}:${fashion.decalTileColors[slot].join()}`;

    if (!indices.has(key)) {
      const index = layers.length;

      indices.set(key, index);
      layers.push({
        colorMap,
        normalMap: pbr ? fashion.decalNormalMaps[slot] : "",
        rmMap: pbr ? fashion.decalRmMaps[slot] : "",
        // the game picks the color by the layer, not by the slot
        tileColor: fashion.decalTileColors[index],
      });
    }

    mapping[slot] = indices.get(key)!;
  }

  return { layers, mapping } satisfies TiledDecal;
}

// TextureTransform::GetOrComputeMatrix, for row vectors: shear, scale,
// rotation, then translation
function tileMatrix({
  shear,
  scale,
  rotation,
  offset,
}: CamouflageTileTransform) {
  const radians = MathUtils.degToRad(rotation);
  const sin = Math.sin(radians);
  const cos = Math.cos(radians);
  const shearMatrix = new Matrix3().set(
    ...[1 + shear[0] * shear[1], shear[1], 0],
    ...[shear[0], 1, 0],
    ...[0, 0, 1],
  );
  const scaleMatrix = new Matrix3().set(
    ...[scale[0], 0, 0],
    ...[0, scale[1], 0],
    ...[0, 0, 1],
  );
  const rotationMatrix = new Matrix3().set(
    ...[cos, sin, 0],
    ...[-sin, cos, 0],
    ...[0, 0, 1],
  );
  const translationMatrix = new Matrix3().set(
    ...[1, 0, 0],
    ...[0, 1, 0],
    ...[offset[0], offset[1], 1],
  );

  return shearMatrix
    .multiply(scaleMatrix)
    .multiply(rotationMatrix)
    .multiply(translationMatrix);
}

const SLOT_PARTS = new Map([
  [CamouflageSlot.Hull, CamouflagePart.Hull],
  [CamouflageSlot.Turret, CamouflagePart.Turret],
  [CamouflageSlot.Mask, CamouflagePart.Mask],
  [CamouflageSlot.Gun, CamouflagePart.Gun],
]);

/**
 * SCamouflageApplier::SetJointTileTransforms: HullSkeleton's joint for the
 * slot gets the general transform, then its part's. Rows multiply a row
 * vector of the UV, after scaling, around 0.5. Meshes outside HullSkeleton
 * (wheels, the chassis) get none, so pass no slot for them.
 */
export function tiledDecalTransform(
  fashion: CamouflageFashion,
  slot: CamouflageSlot | undefined,
) {
  // TODO: port ObtainVehicleTextureTransforms, multiplied in after these
  if (slot === undefined) return new Matrix3();

  const general = tileMatrix(fashion.tileTransforms[CamouflagePart.General]);
  const part = tileMatrix(fashion.tileTransforms[SLOT_PARTS.get(slot)!]);

  return general.multiply(part);
}
