import { alias, fashionNodeTextures } from "@blitzkit/core";
import type {
  CamouflageDefinitions,
  CamouflageFashionNode,
} from "@blitzkit/protos";

export enum CamouflageTextureMap {
  Color = "color",
  Alpha = "alpha",
  Swatch = "swatch",
  OpaqueSwatch = "opaque-swatch",
  Normal = "normal",
  RoughnessMetallic = "rm",
}

export interface CamouflageTexture {
  map: CamouflageTextureMap;
  // relative to Data/3d/Tanks/Camouflages, without an extension
  path: string;
}

export function camouflageTextureURL({ map, path }: CamouflageTexture) {
  return alias("media", `camouflages/${map}/${path}.webp`);
}

function fashionTextures(fashion: CamouflageFashionNode) {
  const { texture, colorMap, normalMap, rmMap } = fashionNodeTextures(fashion);
  const color = [...texture, ...colorMap];

  return [
    ...color.map((path) => ({ map: CamouflageTextureMap.Color, path })),
    ...color.map((path) => ({ map: CamouflageTextureMap.Alpha, path })),
    // the shop only draws the hull texture
    { map: CamouflageTextureMap.Swatch, path: fashion.texture },
    { map: CamouflageTextureMap.OpaqueSwatch, path: fashion.texture },
    ...normalMap.map((path) => ({ map: CamouflageTextureMap.Normal, path })),
    ...rmMap.map((path) => ({
      map: CamouflageTextureMap.RoughnessMetallic,
      path,
    })),
  ].filter(
    (texture): texture is CamouflageTexture =>
      texture.path !== undefined && texture.path !== "",
  );
}

// every texture any camouflage, nation or tank override refers to, once
export function camouflageTextures(definitions: CamouflageDefinitions) {
  const textures = new Map<string, CamouflageTexture>();

  for (const camouflage of Object.values(definitions.camouflages)) {
    const fashions = [
      camouflage.fashion,
      ...Object.values(camouflage.overrides).flatMap((override) => [
        override.fashion,
        ...Object.values(override.tanks),
      ]),
    ];

    for (const fashion of fashions) {
      if (fashion === undefined) continue;

      for (const texture of fashionTextures(fashion)) {
        textures.set(`${texture.map}:${texture.path}`, texture);
      }
    }
  }

  return [...textures.values()];
}
