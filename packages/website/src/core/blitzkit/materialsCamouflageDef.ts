/**
 * A tank material that takes camouflages, as the model's glTF writes it. The
 * game only paints materials with their own `decalmask` texture.
 */
export const BLITZKIT_MATERIALS_CAMOUFLAGE = "BLITZKIT_materials_camouflage";

export interface MaterialsCamouflageDef {
  // the game's `maskMap` red times alpha, or `decalmask` without PBR
  maskTexture: { index: number; texCoord?: number };
  // TankFactoryUtils::CalculateMaterialScaleFactors of the root material
  scaleFactor: number;
  // the game only blends PBR camouflages into materials with a `baseColorMap`
  pbr: boolean;
}
