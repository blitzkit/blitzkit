import {
  alias,
  CamouflageSwatchKind,
  type CamouflageTextureSwatch,
  type ShopCamouflage,
} from "@blitzkit/core";
import {
  camouflageTextureURL,
  CamouflageTextureMap,
} from "./camouflageTextures";

function swatchTextureMap({ ignoreAlpha }: CamouflageTextureSwatch) {
  if (ignoreAlpha) return CamouflageTextureMap.OpaqueSwatch;

  return CamouflageTextureMap.Swatch;
}

export function camouflageSwatchURL(item: ShopCamouflage) {
  switch (item.swatch.kind) {
    case CamouflageSwatchKind.Icon:
      return alias("api", `icons/camouflages/${item.camouflage.id}.webp`);

    case CamouflageSwatchKind.Texture:
      return camouflageTextureURL({
        map: swatchTextureMap(item.swatch),
        path: item.swatch.texture,
      });
  }
}
