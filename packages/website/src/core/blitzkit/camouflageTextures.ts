import { alias } from "@blitzkit/core";
import { ChunkLayout, chunkLayout } from "./chunkLayout";
import type {
  CamouflageDefinitions,
  CamouflageFashionNode,
} from "@blitzkit/protos";

export enum CamouflageTextureMap {
  Color = "color",
  Alpha = "alpha",
  Swatch = "swatch",
  Normal = "normal",
  RoughnessMetallic = "rm",
}

export interface CamouflageTexture {
  map: CamouflageTextureMap;
  // relative to Data/3d/Tanks/Camouflages, without an extension
  path: string;
}

export function camouflageTextureURL({ map, path }: CamouflageTexture) {
  switch (chunkLayout()) {
    case ChunkLayout.Shared:
      return alias("media", `camouflages/${map}/${path}.webp`);

    case ChunkLayout.Split:
      return alias("models_camouflages", `${map}/${path}.webp`);
  }
}

function fashionTextures(fashion: CamouflageFashionNode) {
  const color = [
    fashion.texture,
    fashion.texture_turret,
    fashion.texture_mask,
    fashion.texture_gun,
    fashion.color_map,
    fashion.color_map_turret,
    fashion.color_map_mask,
    fashion.color_map_gun,
  ];
  const normal = [
    fashion.normal_map,
    fashion.normal_map_turret,
    fashion.normal_map_mask,
    fashion.normal_map_gun,
  ];
  const roughnessMetallic = [
    fashion.rm_map,
    fashion.rm_map_turret,
    fashion.rm_map_mask,
    fashion.rm_map_gun,
  ];

  return [
    ...color.map((path) => ({ map: CamouflageTextureMap.Color, path })),
    ...color.map((path) => ({ map: CamouflageTextureMap.Alpha, path })),
    ...color.map((path) => ({ map: CamouflageTextureMap.Swatch, path })),
    ...normal.map((path) => ({ map: CamouflageTextureMap.Normal, path })),
    ...roughnessMetallic.map((path) => ({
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
