import type { Document, Material, Texture } from "@gltf-transform/core";
import { KHRTextureBasisu } from "@gltf-transform/extensions";
import { MAP_TERRAIN_TILE_COUNT } from "../../../config/maps";
import { swizzledChannels } from "../../blitz/pbrTextures";
import { encodeTexture } from "../../textures/encodeTexture";
import type { MapContext } from "./context";
import type { EffectiveMaterial } from "./materials";
import { readMapTexture, setTextureSlot, type RawTexture } from "./textures";

// With a layer per tile each
export interface TileTextures {
  albedos: Texture;
  normals: Texture;
  surfaces: Texture;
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

// Texture arrays are objects, unlike every other texture
function arrayPaths({ textures }: EffectiveMaterial, name: string) {
  const { arrayPaths: paths } = (
    textures as unknown as Record<string, { arrayPaths: string[] }>
  )[name];

  if (paths.length !== MAP_TERRAIN_TILE_COUNT) {
    throw new Error(`Terrain has ${paths.length} tiles`);
  }

  return paths;
}

export function setTileSlots(
  document: Document,
  material: Material,
  { albedos, normals, surfaces }: TileTextures,
) {
  setTextureSlot(document, material, "terrainTileAlbedos", albedos);
  setTextureSlot(document, material, "terrainTileNormals", normals);
  setTextureSlot(document, material, "terrainTileSurfaces", surfaces);
}

// The PBR landscape's tiles, which the land around it can share
export function createTileLoader(context: MapContext) {
  const { document } = context;
  const pending = new Map<string, Promise<TileTextures>>();
  const loaded = new Map<string, TileTextures>();

  function readArray(paths: string[]) {
    return Promise.all(
      paths.map((path) =>
        readMapTexture(context, path.replace(/\.(tga|png)$/, ".tex")),
      ),
    );
  }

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

  async function encode(effective: EffectiveMaterial, key: string) {
    document.createExtension(KHRTextureBasisu).setRequired(true);

    const [tileAlbedos, tileNormals, tileSurfaces] = await Promise.all([
      readArray(arrayPaths(effective, "tileAlbedoHeightArray")),
      readArray(arrayPaths(effective, "tileNormalArray")),
      readArray(arrayPaths(effective, "tileRoughnessAOArray")),
    ]);
    const [albedos, normals, surfaces] = await Promise.all([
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
    const tiles: TileTextures = { albedos, normals, surfaces };

    loaded.set(key, tiles);

    return tiles;
  }

  function keyOf(effective: EffectiveMaterial) {
    return [
      ...arrayPaths(effective, "tileAlbedoHeightArray"),
      ...arrayPaths(effective, "tileNormalArray"),
      ...arrayPaths(effective, "tileRoughnessAOArray"),
    ].join("-");
  }

  return {
    load(effective: EffectiveMaterial) {
      const key = keyOf(effective);

      if (!pending.has(key)) pending.set(key, encode(effective, key));

      return pending.get(key)!;
    },

    get(effective: EffectiveMaterial) {
      return loaded.get(keyOf(effective))!;
    },
  };
}

export type TileLoader = ReturnType<typeof createTileLoader>;
