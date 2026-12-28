import { Box3, Mesh, type BufferAttribute, type Object3D } from "three";

export interface Heightfield {
  // Samples along each side
  size: number;
  bounds: Box3;
  heights: Float32Array;
}

export function findTerrain(scene: Object3D) {
  const terrain = scene.getObjectByName("terrain");
  const mesh =
    terrain instanceof Mesh
      ? terrain
      : terrain?.children.find((child) => child instanceof Mesh);

  return mesh instanceof Mesh ? mesh : null;
}

export function readHeightfield(terrain: Mesh) {
  const positions = terrain.geometry.getAttribute(
    "position",
  ) as BufferAttribute;
  const size = Math.round(Math.sqrt(positions.count));
  const bounds = new Box3().setFromBufferAttribute(positions);
  const columnScale = (size - 1) / (bounds.max.x - bounds.min.x);
  const rowScale = (size - 1) / (bounds.max.y - bounds.min.y);
  const heights = new Float32Array(size ** 2);

  // The exporter reorders the vertices for compression, so their place in the
  // grid has to come from their position
  for (let index = 0; index < positions.count; index++) {
    const column = Math.round(
      (positions.getX(index) - bounds.min.x) * columnScale,
    );
    const row = Math.round((positions.getY(index) - bounds.min.y) * rowScale);

    heights[row * size + column] = positions.getZ(index);
  }

  return { size, bounds, heights } satisfies Heightfield;
}
