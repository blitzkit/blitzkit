import type { Camouflage, CamouflageFashionNode } from "@blitzkit/protos";
import { alias } from "../blitzkit/alias";
import { fashionNodeTextures } from "./camouflageFashion";

export enum CamouflageTextureMap {
  Color = "color",
  Alpha = "alpha",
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
    ...normalMap.map((path) => ({ map: CamouflageTextureMap.Normal, path })),
    ...rmMap.map((path) => ({
      map: CamouflageTextureMap.RoughnessMetallic,
      path,
    })),
  ].filter(
    (texture): texture is CamouflageTexture => texture.path !== undefined,
  );
}

// every texture any camouflage, nation or tank override refers to, once
export function listCamouflageTextures(
  camouflages: Pick<Camouflage, "fashion" | "overrides">[],
) {
  const textures = new Map<string, CamouflageTexture>();

  for (const camouflage of camouflages) {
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
        textures.set(`${texture.map}-${texture.path}`, texture);
      }
    }
  }

  return [...textures.values()];
}
