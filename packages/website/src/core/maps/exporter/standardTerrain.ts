import { KHRTextureBasisu } from "@gltf-transform/extensions";
import { times } from "lodash-es";
import sharp, { type Sharp } from "sharp";
import {
  MAP_TERRAIN_TILE_COUNT,
  MAP_TEXTURE_QUALITY,
} from "../../../config/maps";
import { interleave, swizzledChannels } from "../../blitz/pbrTextures";
import { encodeTexture } from "../../textures/encodeTexture";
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

function channelOf(image: RawTexture, channel: number) {
  const count = image.width * image.height;
  const values = Buffer.alloc(count);

  for (let index = 0; index < count; index++) {
    values[index] = image.data[index * image.channels + channel];
  }

  return values;
}

function resizeChannel(
  channel: Buffer,
  from: RawTexture,
  to: RawTexture,
  flip = false,
) {
  const { width, height } = from;

  return sharp(channel, { raw: { width, height, channels: 1 } })
    .flip(flip)
    .resize(to.width, to.height)
    .extractChannel(0)
    .raw()
    .toBuffer();
}

// Two unrelated values, as GPU formats compress them best: colors apart from alpha
function valuePair({ x, y }: ReturnType<typeof swizzledChannels>) {
  const pixels = Buffer.alloc(x.length * 4);

  for (let index = 0; index < x.length; index++) {
    pixels.fill(x[index], index * 4, index * 4 + 3);
    pixels[index * 4 + 3] = y[index];
  }

  return pixels;
}

// Ports the inputs of tilemask-fp.sl's LANDSCAPE_PBR
// TODO: port LANDSCAPE_HAS_METALLIC_AND_EMISSION, which no map has yet
export async function createStandardTerrainMaterial(
  context: MapContext,
  landscape: EffectiveMaterial,
) {
  const { document } = context;
  const { properties } = landscape;
  // Texture arrays are objects, unlike every other texture
  const textures = landscape.textures as Record<string, any>;

  function readArray(name: string) {
    const paths: string[] = textures[name].arrayPaths;

    if (paths.length !== MAP_TERRAIN_TILE_COUNT) {
      throw new Error(`Terrain has ${paths.length} tiles`);
    }

    return Promise.all(
      paths.map((path) =>
        readMapTexture(context, path.replace(/\.(tga|png)$/, ".tex")),
      ),
    );
  }

  async function lossyTexture(name: string, image: Sharp) {
    const bytes = await image.webp({ quality: MAP_TEXTURE_QUALITY }).toBuffer();

    return document
      .createTexture(name)
      .setMimeType("image/webp")
      .setImage(bytes);
  }

  // One texture with a layer per tile
  async function tileTexture(
    name: string,
    images: RawTexture[],
    layers: Buffer[],
    srgb: boolean,
  ) {
    const [{ width, height }] = images;

    for (const image of images) {
      if (image.width !== width || image.height !== height) {
        throw new Error("Terrain tiles differ in size");
      }
    }

    const encoded = await encodeTexture({
      layers,
      width,
      height,
      srgb,
      repeat: true,
    });

    return document
      .createTexture(name)
      .setMimeType("image/ktx2")
      .setImage(encoded);
  }

  document.createExtension(KHRTextureBasisu).setRequired(true);

  const [
    albedo,
    normal,
    lightmap,
    mask,
    tileAlbedos,
    tileNormals,
    tileSurfaces,
  ] = await Promise.all([
    readMapTexture(context, textures.pbrAlbedoRoughnessMap),
    readMapTexture(context, textures.pbrLandscapeNormalMap),
    readMapTexture(context, textures.pbrLandscapeLightmap),
    readMapTexture(context, textures.tileMaskHeightBlend),
    readArray("tileAlbedoHeightArray"),
    readArray("tileNormalArray"),
    readArray("tileRoughnessAOArray"),
  ]);

  const normals = swizzledChannels(normal);
  const { x: sunlight, y: occlusion } = swizzledChannels(lightmap);

  // The game flips the coordinates it reads this one normal map with
  const [normalX, normalY, resizedOcclusion, roughness, resizedSunlight] =
    await Promise.all([
      resizeChannel(normals.x, normal, normal, true),
      resizeChannel(normals.y, normal, normal, true),
      resizeChannel(occlusion, lightmap, normal),
      resizeChannel(channelOf(albedo, 3), albedo, mask),
      resizeChannel(sunlight, lightmap, mask),
    ]);

  const [
    albedoTexture,
    surfaceTexture,
    maskTexture,
    maskAuxiliaryTexture,
    tileAlbedosTexture,
    tileNormalsTexture,
    tileSurfacesTexture,
  ] = await Promise.all([
    lossyTexture(
      "terrainAlbedo",
      sharp(albedo.data, { raw: albedo }).removeAlpha(),
    ),
    losslessTexture(
      context,
      "terrainSurface",
      interleave(normal.width, normal.height, [
        normalX,
        normalY,
        resizedOcclusion,
      ]),
    ),
    losslessTexture(
      context,
      "terrainMask",
      sharp(mask.data, { raw: mask }).removeAlpha(),
    ),
    losslessTexture(
      context,
      "terrainMaskAuxiliary",
      interleave(mask.width, mask.height, [
        channelOf(mask, 3),
        roughness,
        resizedSunlight,
      ]),
    ),
    tileTexture(
      "terrainTileAlbedos",
      tileAlbedos,
      tileAlbedos.map(({ data }) => data),
      true,
    ),
    tileTexture(
      "terrainTileNormals",
      tileNormals,
      tileNormals.map((tile) => valuePair(swizzledChannels(tile))),
      false,
    ),
    tileTexture(
      "terrainTileSurfaces",
      tileSurfaces,
      tileSurfaces.map((tile) => valuePair(swizzledChannels(tile))),
      false,
    ),
  ]);

  const material = document.createMaterial("terrain").setExtras({
    kind: "terrain",
    standard: true,
    pbr: true,
    fog: readMaterialFog(landscape),
    textureTiling: readFloats(properties.textureTiling, 2) ?? [50, 50],
    tileScales: times(MAP_TERRAIN_TILE_COUNT, (index) =>
      readFloat(properties[`tileScale${index}`], 1),
    ),
    heightBlend: {
      scale: readFloats(properties.heightMapScaleColor, 4) ?? [1, 1, 1, 1],
      offset: readFloats(properties.heightMapOffsetColor, 4) ?? [0, 0, 0, 0],
      softness: readFloats(properties.heightMapSoftnessColor, 4) ?? [
        0, 0, 0, 0,
      ],
      weight: readFloat(properties.tilemaskWeight, 0.15),
    },
  } satisfies MapMaterialExtras);

  setTextureSlot(document, material, "terrainAlbedo", albedoTexture);
  setTextureSlot(document, material, "terrainSurface", surfaceTexture);
  setTextureSlot(document, material, "terrainMask", maskTexture);
  setTextureSlot(
    document,
    material,
    "terrainMaskAuxiliary",
    maskAuxiliaryTexture,
  );
  setTextureSlot(document, material, "terrainTileAlbedos", tileAlbedosTexture);
  setTextureSlot(document, material, "terrainTileNormals", tileNormalsTexture);
  setTextureSlot(
    document,
    material,
    "terrainTileSurfaces",
    tileSurfacesTexture,
  );

  return material;
}
