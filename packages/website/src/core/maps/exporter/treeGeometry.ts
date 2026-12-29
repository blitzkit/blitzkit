import { VertexAttribute } from "@blitzkit/core";
import { chunk, sum, times } from "lodash-es";
import { Box3, Color, SRGBColorSpace, Vector3 } from "three";
import { readFloat, readFloats, type EffectiveMaterial } from "./materials";

const DEFAULT_SPHERE_BEND_AXIS = 2;

enum TreeOrigin {
  Middle,
  Base,
}

export function triangleNormal(triangle: number[], positions: number[][]) {
  const [a, b, c] = triangle.map((index) => new Vector3(...positions[index]));

  return b.sub(a).cross(c.sub(a));
}

// Away from a point of the tree, relative to its size, like the game's
// SPHERICAL_LIT does from the middle
function sphericalNormals(positions: number[][], origin = TreeOrigin.Middle) {
  const points = positions.map((position) => new Vector3(...position));
  const bounds = new Box3().setFromPoints(points);
  const middle = bounds.getCenter(new Vector3());
  // Trees far away can be flat
  const smallest = new Vector3().setScalar(Number.EPSILON);
  const size = bounds.getSize(new Vector3()).max(smallest);

  if (origin === TreeOrigin.Base) middle.z = bounds.min.z;

  return points.map((point) => {
    const normal = point.sub(middle).divide(size);

    if (normal.lengthSq() === 0) normal.set(0, 0, 1);

    return normal.normalize().toArray();
  });
}

// Of the surface itself, smooth across the vertices at the same position
function surfaceNormals(indices: number[], positions: number[][]) {
  const keys = positions.map((position) => position.join("-"));
  const sums = new Map(keys.map((key) => [key, new Vector3()]));

  for (const triangle of chunk(indices, 3)) {
    const normal = triangleNormal(triangle, positions);

    for (const index of triangle) sums.get(keys[index])!.add(normal);
  }

  const normals = keys.map((key) => sums.get(key)!.clone().normalize());
  const outward = sphericalNormals(positions);
  const agreement = sum(
    normals.map((normal, index) => normal.dot(new Vector3(...outward[index]))),
  );
  // Some trees are wound backwards
  const side = agreement < 0 ? -1 : 1;

  return normals.map((normal, index) =>
    normal.lengthSq() === 0
      ? outward[index]
      : normal.multiplyScalar(side).toArray(),
  );
}

// Ports normalSphereBend of the PBR trees
function bendNormals(
  normals: number[][],
  positions: number[][],
  { properties }: EffectiveMaterial,
) {
  const term = readFloat(properties.normalSphereBendTerm, 0);

  if (term === 0) return normals;

  const center = readFloats(properties.normalSphereBendCenter, 3) ?? [0, 0, 0];
  const squish = readFloat(properties.normalSphereBendZSquish, 1);
  const axis = readFloat(
    properties.normalSphereBendAxis,
    DEFAULT_SPHERE_BEND_AXIS,
  );
  const middle = new Vector3(...center);

  return normals.map((normal, index) => {
    const outward = new Vector3(...positions[index]).sub(middle);

    outward.setComponent(axis, outward.getComponent(axis) * squish).normalize();

    return new Vector3(...normal).lerp(outward, term).normalize().toArray();
  });
}

export function treeNormals(
  indices: number[],
  attributes: Map<VertexAttribute, number[][]>,
  effective: EffectiveMaterial,
  isFoliage: boolean,
) {
  const positions = attributes.get(VertexAttribute.VERTEX)!;
  let normals = attributes.get(VertexAttribute.NORMAL);

  if (normals === undefined) {
    // The game doesn't light the others by direction, and the shade below their
    // leaves is in their colors already, so none of them face down
    const origin = effective.fxName!.includes("SphericalLit")
      ? TreeOrigin.Middle
      : TreeOrigin.Base;

    normals = isFoliage
      ? sphericalNormals(positions, origin)
      : surfaceNormals(indices, positions);
  }

  return bendNormals(normals, positions, effective);
}

// The side of each vertex that three should take for the front. Those of leaves
// that turn always show the camera the side that faces z.
export function treeFronts(
  normals: number[][],
  pivots: number[][] | undefined,
) {
  return normals.map((normal, index) =>
    pivots !== undefined && pivots[index][3] !== 0 ? [0, 0, 1] : normal,
  );
}

// The occlusion of the leaves deeper in the tree and their tint. The light baked for
// the whole tree is in treeLight.
export function treeColors(
  colors: number[][],
  { fxName, properties }: EffectiveMaterial,
) {
  let tint = [1, 1, 1];
  let scale = 1;
  let offset = 0;

  if (fxName!.endsWith("/SpeedTree.material")) {
    tint = readFloats(properties.treeLeafColorMul, 4) ?? [0.5, 0.5, 0.5, 0.5];
    scale = readFloat(properties.treeLeafOcclusionMul, 0.5);
    offset = readFloat(properties.treeLeafOcclusionOffset, 0);
  } else {
    const [brightness, contrast] = readFloats(
      properties.vertexAOBrightnessContrast,
      2,
    ) ?? [0, 1];

    scale = contrast;
    offset = 0.5 * (1 - contrast) + brightness;
  }

  return colors.map((color) => {
    const [red, green, blue] = times(3, (channel) =>
      Math.max(color[channel] * tint[channel] * scale + offset, 0),
    );

    // The game multiplies colors as they are stored, not in linear space
    return new Color().setRGB(red, green, blue, SRGBColorSpace).toArray();
  });
}
