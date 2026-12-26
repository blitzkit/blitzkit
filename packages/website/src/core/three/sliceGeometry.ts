import { BufferAttribute, BufferGeometry } from "three";
import { TRACK_SLICE_EPSILON } from "../../config/suspension";

// Cuts triangles along planes across the Z axis, so that a long flat surface can
// bend there. Planes are in ascending order
export function sliceGeometry(geometry: BufferGeometry, planes: number[]) {
  const names = Object.keys(geometry.attributes);
  const sizes = names.map((name) => geometry.attributes[name].itemSize);
  const positionIndex = names.indexOf("position");

  // Values of each vertex, per attribute
  const vertices = names.map((name, nameIndex) => {
    const attribute = geometry.attributes[name];
    const values: number[] = [];

    for (let vertex = 0; vertex < attribute.count; vertex++) {
      for (let component = 0; component < sizes[nameIndex]; component++) {
        values.push(attribute.getComponent(vertex, component));
      }
    }

    return values;
  });
  const cuts = new Map<string, number>();

  function depth(vertex: number) {
    return vertices[positionIndex][vertex * 3 + 2];
  }

  // Neighboring triangles share the cuts of their edge
  function cutEdge(a: number, b: number, plane: number) {
    const first = Math.min(a, b);
    const second = Math.max(a, b);
    const key = `${first}-${second}-${plane}`;

    if (cuts.has(key)) return cuts.get(key)!;

    const cut = vertices[positionIndex].length / 3;
    const t = (plane - depth(first)) / (depth(second) - depth(first));

    vertices.forEach((values, nameIndex) => {
      const size = sizes[nameIndex];

      for (let component = 0; component < size; component++) {
        const from = values[first * size + component];
        const to = values[second * size + component];

        values.push(from + t * (to - from));
      }
    });
    cuts.set(key, cut);

    return cut;
  }

  function clip(polygon: number[], plane: number, side: number) {
    const clipped: number[] = [];

    polygon.forEach((vertex, index) => {
      const next = polygon[(index + 1) % polygon.length];
      const distance = (depth(vertex) - plane) * side;
      const nextDistance = (depth(next) - plane) * side;

      if (distance >= -TRACK_SLICE_EPSILON) clipped.push(vertex);

      if (
        Math.min(distance, nextDistance) < -TRACK_SLICE_EPSILON &&
        Math.max(distance, nextDistance) > TRACK_SLICE_EPSILON
      ) {
        clipped.push(cutEdge(vertex, next, plane));
      }
    });

    return clipped;
  }

  const indices: number[] = [];
  const index = geometry.index!;

  function push(polygon: number[]) {
    for (let corner = 2; corner < polygon.length; corner++) {
      indices.push(polygon[0], polygon[corner - 1], polygon[corner]);
    }
  }

  for (let offset = 0; offset < index.count; offset += 3) {
    let rest = [
      index.getX(offset),
      index.getX(offset + 1),
      index.getX(offset + 2),
    ];

    for (const plane of planes) {
      const depths = rest.map(depth);

      if (Math.max(...depths) <= plane + TRACK_SLICE_EPSILON) break;
      if (Math.min(...depths) >= plane - TRACK_SLICE_EPSILON) continue;

      const before = clip(rest, plane, -1);

      push(before);
      rest = clip(rest, plane, 1);
    }

    push(rest);
  }

  const sliced = new BufferGeometry();

  names.forEach((name, nameIndex) => {
    const array = new Float32Array(vertices[nameIndex]);
    const attribute = new BufferAttribute(array, sizes[nameIndex]);

    sliced.setAttribute(name, attribute);
  });
  sliced.setIndex(indices);

  return sliced;
}
