// a node is two vec4s: min.xyz + miss link, max.xyz + leaf code
export const BVH_NODE_STRIDE = 8;
// a leaf's code is first * 2 ** LEAF_COUNT_BITS + count, an inner node's is -1
export const LEAF_COUNT_BITS = 3;

const MAX_LEAF_SIZE = 4;
const LEAF_COUNT_SCALE = 2 ** LEAF_COUNT_BITS;

/**
 * A bounding volume hierarchy laid out in depth first order for stackless
 * traversal: on a hit, inner nodes continue to the next node (their first
 * child) and on a miss, or after a leaf, to their miss link, the first node
 * after their subtree.
 */
export interface FlatBvh {
  nodes: Float32Array;
  nodeCount: number;
  // triangle indices in leaf order
  order: Uint32Array;
}

// positions holds 9 floats per triangle
export function buildBvh(positions: Float32Array) {
  const triangleCount = positions.length / 9;
  const centroids = new Float32Array(triangleCount * 3);
  const order = new Uint32Array(triangleCount);
  const nodes: number[] = [];

  for (let triangle = 0; triangle < triangleCount; triangle++) {
    const base = triangle * 9;

    order[triangle] = triangle;

    for (let axis = 0; axis < 3; axis++) {
      centroids[triangle * 3 + axis] =
        (positions[base + axis] +
          positions[base + 3 + axis] +
          positions[base + 6 + axis]) /
        3;
    }
  }

  function build(start: number, end: number) {
    const index = nodes.length / BVH_NODE_STRIDE;
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    const centroidMin = [Infinity, Infinity, Infinity];
    const centroidMax = [-Infinity, -Infinity, -Infinity];

    for (let cursor = start; cursor < end; cursor++) {
      const triangle = order[cursor];
      const base = triangle * 9;

      for (let axis = 0; axis < 3; axis++) {
        const centroid = centroids[triangle * 3 + axis];

        centroidMin[axis] = Math.min(centroidMin[axis], centroid);
        centroidMax[axis] = Math.max(centroidMax[axis], centroid);

        for (let vertex = 0; vertex < 9; vertex += 3) {
          const value = positions[base + vertex + axis];

          min[axis] = Math.min(min[axis], value);
          max[axis] = Math.max(max[axis], value);
        }
      }
    }

    nodes.push(min[0], min[1], min[2], 0, max[0], max[1], max[2], -1);

    const count = end - start;

    if (count <= MAX_LEAF_SIZE) {
      nodes[index * BVH_NODE_STRIDE + 7] = start * LEAF_COUNT_SCALE + count;
    } else {
      const extents = centroidMax.map(
        (value, axis) => value - centroidMin[axis],
      );
      const axis = extents.indexOf(Math.max(...extents));
      const middle = start + Math.floor(count / 2);
      // sorts order in place
      order
        .subarray(start, end)
        .sort((a, b) => centroids[a * 3 + axis] - centroids[b * 3 + axis]);

      build(start, middle);
      build(middle, end);
    }

    nodes[index * BVH_NODE_STRIDE + 3] = nodes.length / BVH_NODE_STRIDE;
  }

  if (triangleCount > 0) build(0, triangleCount);

  return {
    nodes: new Float32Array(nodes),
    nodeCount: nodes.length / BVH_NODE_STRIDE,
    order,
  } satisfies FlatBvh;
}
