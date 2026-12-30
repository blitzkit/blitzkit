import {
  HEIGHTMAP_MAX,
  HeightmapReadStream,
  heightmapSample,
} from "@blitzkit/core";
import { vfs } from "../../blitzkit/vfs";
import type { MapSceneExtras } from "../extras";
import {
  addExtras,
  createAccessor,
  type DataNode,
  type MapContext,
} from "./context";
import { effectiveMaterial } from "./materials";
import { createStandardTerrainMaterial } from "./standardTerrain";
import { createTiledTerrainMaterial } from "./tiledTerrain";
import type { TileLoader } from "./tileTextures";

export interface Heightmap {
  // Samples along each side
  size: number;
  bounds: number[];
  heightAt(column: number, row: number): number;
  heightAtPosition(x: number, y: number): number;
}

export async function loadHeightmap(
  { directory }: MapContext,
  renderObject: Record<string, any>,
) {
  const file = await vfs.file(`Data/3d/${directory}/${renderObject.hmap}`);
  const heightmap = new HeightmapReadStream(
    file.buffer.slice(
      file.byteOffset,
      file.byteOffset + file.byteLength,
    ) as ArrayBuffer,
  ).heightmap();
  const { size } = heightmap;
  const bounds = Array.from(new Float32Array(renderObject.bbox));
  const [minX, minY, minZ, maxX, maxY, maxZ] = bounds;

  // Ports Heightmap::GetPoint, which puts the samples a size-th of the map apart
  // and repeats the last ones at the far edges
  function heightAt(column: number, row: number) {
    const sample = heightmapSample(
      heightmap,
      Math.min(column, size - 1),
      Math.min(row, size - 1),
    );

    return minZ + (sample / HEIGHTMAP_MAX) * (maxZ - minZ);
  }

  function heightAtPosition(x: number, y: number) {
    const column = ((x - minX) / (maxX - minX)) * size;
    const row = ((y - minY) / (maxY - minY)) * size;
    const column0 = Math.max(0, Math.min(size - 1, Math.floor(column)));
    const row0 = Math.max(0, Math.min(size - 1, Math.floor(row)));
    const fractionX = column - column0;
    const fractionY = row - row0;
    const top =
      heightAt(column0, row0) * (1 - fractionX) +
      heightAt(column0 + 1, row0) * fractionX;
    const bottom =
      heightAt(column0, row0 + 1) * (1 - fractionX) +
      heightAt(column0 + 1, row0 + 1) * fractionX;

    return top * (1 - fractionY) + bottom * fractionY;
  }

  return { size, bounds, heightAt, heightAtPosition } satisfies Heightmap;
}

export function findLandscapeNode(
  materialNodes: Map<bigint, DataNode>,
  texture: string,
) {
  return [...materialNodes.values()].find(
    (node) =>
      node.textures?.[texture] ?? node.configArchive_0?.textures?.[texture],
  );
}

export async function createTerrain(
  context: MapContext,
  materialNodes: Map<bigint, DataNode>,
  renderObject: Record<string, any>,
  tiles: TileLoader,
) {
  const { document, scene } = context;
  const heightmap = await loadHeightmap(context, renderObject);
  const { size, bounds, heightAt } = heightmap;

  addExtras(scene, { mapBounds: bounds } satisfies MapSceneExtras);

  const [minX, minY, , maxX, maxY] = bounds;
  const side = size + 1;
  const positions = new Float32Array(side ** 2 * 3);
  const uvs = new Float32Array(side ** 2 * 2);
  const indices = new Uint32Array(size ** 2 * 6);

  for (let row = 0; row < side; row++) {
    for (let column = 0; column < side; column++) {
      const u = column / size;
      const v = row / size;
      const index = row * side + column;

      positions[index * 3] = minX + u * (maxX - minX);
      positions[index * 3 + 1] = minY + v * (maxY - minY);
      positions[index * 3 + 2] = heightAt(column, row);
      uvs[index * 2] = u;
      uvs[index * 2 + 1] = 1 - v;
    }
  }

  let offset = 0;

  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const a = row * side + column;
      const b = a + 1;
      const c = a + side;
      const d = c + 1;

      indices.set([a, b, d, a, d, c], offset);
      offset += 6;
    }
  }

  // The lightmap is on the material of the landscape itself, which inherits the
  // rest
  const pbrNode = findLandscapeNode(materialNodes, "pbrLandscapeLightmap");
  const landscapeNode =
    pbrNode ?? findLandscapeNode(materialNodes, "colorTexture");

  if (landscapeNode === undefined) {
    throw new Error(`${context.directory} has a landscape without a material`);
  }

  const landscape = effectiveMaterial(landscapeNode, materialNodes);
  const material =
    pbrNode === undefined
      ? await createTiledTerrainMaterial(context, landscape)
      : await createStandardTerrainMaterial(context, landscape, tiles);

  const primitive = document
    .createPrimitive()
    .setMaterial(material)
    .setIndices(createAccessor(context, "SCALAR", indices))
    .setAttribute("POSITION", createAccessor(context, "VEC3", positions))
    .setAttribute("TEXCOORD_0", createAccessor(context, "VEC2", uvs));

  return document
    .createNode("terrain")
    .setMesh(document.createMesh("terrain").addPrimitive(primitive));
}
