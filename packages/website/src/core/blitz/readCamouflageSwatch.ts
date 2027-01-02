import {
  IMAGE_QUALITY,
  CamouflageSwatchKind,
  type CamouflageSwatch,
} from "@blitzkit/core";
import sharp from "sharp";
import { CAMOUFLAGE_SWATCH_SIZE } from "../../config/camouflages";
import { vfs } from "../blitzkit/vfs";
import { readPackedSprite } from "./readSprite";
import { readTexture } from "@blitzkit/core/src/images/readTexture";

async function readIconSwatch(icon: string) {
  const path = icon.replace(/\.txt$/, "");
  const dense = `${path}@2x.packed.webp`;
  const isDense = await vfs.resolve(dense);

  return await readPackedSprite(
    isDense ? dense : `${path}.packed.webp`,
    CAMOUFLAGE_SWATCH_SIZE,
  );
}

async function readTextureSwatch(texture: string, ignoreAlpha: boolean) {
  const raw = await readTexture(
    vfs,
    `Data/3d/Tanks/Camouflages/${texture}.tex`,
  );
  let image = sharp(raw.data, { raw });

  if (ignoreAlpha) {
    // sharp resizes before it removes the alpha, which would weigh the color
    const { data, info } = await image
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    image = sharp(data, { raw: info });
  }

  const swatch = await image
    .resize(CAMOUFLAGE_SWATCH_SIZE, CAMOUFLAGE_SWATCH_SIZE)
    .webp({ quality: IMAGE_QUALITY })
    .toBuffer();

  return new Uint8Array(swatch);
}

export async function readCamouflageSwatch(swatch: CamouflageSwatch) {
  switch (swatch.kind) {
    case CamouflageSwatchKind.Icon:
      return await readIconSwatch(swatch.icon);

    case CamouflageSwatchKind.Texture:
      return await readTextureSwatch(swatch.texture, swatch.ignoreAlpha);
  }
}
