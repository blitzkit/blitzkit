import { times } from "lodash-es";
import sharp from "sharp";
import { MAP_TERRAIN_TILE_COUNT } from "../../../config/maps";
import { interleave } from "../../blitz/pbrTextures";
import type { MapMaterialExtras } from "../extras";
import type { MapContext } from "./context";
import { readMaterialFog } from "./fog";
import { readFloat, readFloats, type EffectiveMaterial } from "./materials";
import {
  losslessTexture,
  readMapTexture,
  setTextureSlot,
  type RawTexture,
} from "./textures";

function alphaOf(image: RawTexture, width: number, height: number) {
  return image.channels === 4
    ? sharp(image.data, { raw: image })
        .extractChannel(3)
        .resize(width, height)
        .raw()
        .toBuffer()
    : Promise.resolve(Buffer.alloc(width * height, 255));
}

function rgb(image: RawTexture) {
  return sharp(image.data, { raw: image }).removeAlpha();
}

// Ports the inputs of tilemask-fp.sl without LANDSCAPE_PBR. The baked light's
// brightness is in the alpha of colorTexture, or part of the colors on the oldest
// maps, which have no LANDSCAPE_SEPARATE_LIGHTMAP_CHANNEL.
export async function createTiledTerrainMaterial(
  context: MapContext,
  landscape: EffectiveMaterial,
) {
  const { document } = context;
  const { flags, properties, textures } = landscape;

  const separateLight = flags.LANDSCAPE_SEPARATE_LIGHTMAP_CHANNEL === 1;
  const heightBlend = flags.LANDSCAPE_HEIGHT_BLEND === 1;
  const scaledTiles = heightBlend && flags.LANDSCAPE_SCALED_TILES_NON_PBR === 1;

  const [color, mask, tiles, tileHeights] = await Promise.all([
    readMapTexture(context, textures.colorTexture),
    readMapTexture(
      context,
      heightBlend ? textures.tileMaskHeightBlend : textures.tileMask,
    ),
    readMapTexture(context, textures.tileTexture0),
    heightBlend ? readMapTexture(context, textures.tileHeightTexture) : null,
  ]);
  const { width, height } = tiles;

  const [maskAlpha, tilesAlpha, heightAlpha] = await Promise.all([
    alphaOf(mask, mask.width, mask.height),
    alphaOf(tiles, width, height),
    tileHeights === null
      ? Buffer.alloc(width * height)
      : alphaOf(tileHeights, width, height),
  ]);

  const [
    colorTexture,
    maskTexture,
    maskAuxiliaryTexture,
    tilesTexture,
    tilesAuxiliaryTexture,
    lightTexture,
    heightTexture,
  ] = await Promise.all([
    losslessTexture(context, "terrainColor", rgb(color)),
    losslessTexture(context, "terrainMask", rgb(mask)),
    losslessTexture(
      context,
      "terrainMaskAuxiliary",
      interleave(mask.width, mask.height, [maskAlpha]),
    ),
    losslessTexture(context, "terrainTiles", rgb(tiles)),
    losslessTexture(
      context,
      "terrainTilesAuxiliary",
      interleave(width, height, [tilesAlpha, heightAlpha]),
    ),
    separateLight
      ? losslessTexture(
          context,
          "terrainLight",
          sharp(color.data, { raw: color }).extractChannel(3),
        )
      : null,
    tileHeights === null
      ? null
      : losslessTexture(
          context,
          "terrainTileHeights",
          rgb(tileHeights).resize(width, height),
        ),
  ]);

  const material = document.createMaterial("terrain").setExtras({
    kind: "terrain",
    standard: true,
    unlit: true,
    fog: readMaterialFog(landscape),
    textureTiling: readFloats(properties.textureTiling, 2) ?? [50, 50],
    tileColors: times(
      MAP_TERRAIN_TILE_COUNT,
      (index) => readFloats(properties[`tileColor${index}`], 3) ?? [1, 1, 1],
    ),
    tileScales: times(MAP_TERRAIN_TILE_COUNT, (index) =>
      scaledTiles ? readFloat(properties[`tileScale${index}`], 1) : 1,
    ),
    heightBlend: heightBlend
      ? {
          scale: readFloats(properties.heightMapScaleColor, 4) ?? [1, 1, 1, 1],
          offset: readFloats(properties.heightMapOffsetColor, 4) ?? [
            0, 0, 0, 0,
          ],
          softness: readFloats(properties.heightMapSoftnessColor, 4) ?? [
            0, 0, 0, 0,
          ],
          weight: readFloat(properties.tilemaskWeight, 0.15),
        }
      : undefined,
  } satisfies MapMaterialExtras);

  setTextureSlot(document, material, "terrainColor", colorTexture);
  setTextureSlot(document, material, "terrainMask", maskTexture);
  setTextureSlot(
    document,
    material,
    "terrainMaskAuxiliary",
    maskAuxiliaryTexture,
  );
  setTextureSlot(document, material, "terrainTiles", tilesTexture);
  setTextureSlot(
    document,
    material,
    "terrainTilesAuxiliary",
    tilesAuxiliaryTexture,
  );

  if (lightTexture !== null) {
    setTextureSlot(document, material, "terrainLight", lightTexture);
  }

  if (heightTexture !== null) {
    setTextureSlot(document, material, "terrainTileHeights", heightTexture);
  }

  return material;
}
