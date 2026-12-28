import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  Raycaster,
  Vector3,
  type Object3D,
} from "three";
import {
  MAP_BASE_CIRCLE_GROUND_DISTANCE,
  MAP_BASE_CIRCLE_HALF_WIDTH,
} from "../../config/mapBases";
import type { BaseSurface } from "../../types/baseSurface";
import { createGroundSampler } from "./collision";
import type { MapBase, MapNodeExtras } from "./extras";

const VERTICES_PER_POINT = 3;

const down = new Vector3(0, -1, 0);

interface Circle {
  // Relative to the base
  points: Vector3[];
  // Points with nothing between them and the next
  edges: number[];
}

// Finds what circles are drawn on: the landscape and the scenery marked for it.
// The map has to be in place, since scenery is found by casting rays
export function createBaseSurface(map: Object3D) {
  const ground = createGroundSampler(map);
  const distances = new Map<Object3D, number>();
  const raycaster = new Raycaster();

  function collect(object: Object3D, inherited: number | null) {
    const extras = object.userData as MapNodeExtras;
    const distance = extras.baseCircleDistance ?? inherited;

    if (extras.lod !== undefined && extras.lod > 0) return;
    if (object instanceof Mesh && distance !== null) {
      distances.set(object, distance);
    }

    for (const child of object.children) collect(child, distance);
  }

  collect(map, null);

  const scenery = [...distances.keys()];

  return ((x, y, top, depth) => {
    let surface = -Infinity;
    let distance = MAP_BASE_CIRCLE_GROUND_DISTANCE;

    if (ground !== null) {
      const height = ground(x, -y);

      if (height <= top && height >= top - depth) surface = height;
    }

    raycaster.set(new Vector3(x, top, -y), down);
    raycaster.far = depth;

    const hits = raycaster.intersectObjects(scenery, false);

    if (hits.length > 0 && hits[0].point.y > surface) {
      surface = hits[0].point.y;
      distance = distances.get(hits[0].object)!;
    }

    if (surface === -Infinity) return null;

    return surface + distance;
  }) satisfies BaseSurface;
}

// Ports BaseCircleGenerator::CheckAndFillEdges, called where a point is missing
function checkAndFillEdges(
  { points, edges }: Circle,
  pointsToDiscardThreshold: number,
) {
  if (points.length === 0) return;

  if (edges.length > 0) {
    const last = edges.at(-1)!;

    const kept = points.length - pointsToDiscardThreshold;

    if (last === points.length - 1) return;
    if (kept > 0 && last >= kept - 1) points.length = kept;
  }

  if (edges.at(-1) !== points.length - 1) edges.push(points.length - 1);
}

function projectCircle({ position, circle }: MapBase, surface: BaseSurface) {
  const { sectorCount, radius, maxHeight, maxDepth } = circle;
  const threshold = circle.pointsToDiscardThreshold;
  const [centerX, centerY, centerZ] = position;

  const projected: Circle = { points: [], edges: [] };
  const { points, edges } = projected;

  const angleStep = (2 * Math.PI) / sectorCount;
  const top = centerZ + maxHeight;
  const depth = maxHeight + maxDepth;

  for (let index = 0; index < sectorCount; index++) {
    const x = radius * Math.cos(index * angleStep);
    const y = radius * Math.sin(index * angleStep);
    const z = surface(centerX + x, centerY + y, top, depth);

    if (z === null) checkAndFillEdges(projected, threshold);
    else points.push(new Vector3(x, y, z - centerZ));
  }

  // The stretch that runs through the first point is only complete now
  if (edges.length < 2) {
    if (points.length <= threshold) {
      points.length = 0;
      edges.length = 0;
    }

    return projected;
  }

  const first = edges[0];
  const last = edges.at(-1)!;

  if (first - last + points.length <= threshold) {
    points.length = last + 1;
    points.splice(0, first);
    edges.shift();
  }

  return projected;
}

export function createBaseCircleGeometry(base: MapBase, surface: BaseSurface) {
  const { points, edges } = projectCircle(base, surface);
  const geometry = new BufferGeometry();

  const positions: number[] = [];
  const uvs: number[] = [];
  const offsetWeights: number[] = [];
  const indices: number[] = [];

  const inner = 1 - MAP_BASE_CIRCLE_HALF_WIDTH / base.circle.radius;
  const outer = 1 + MAP_BASE_CIRCLE_HALF_WIDTH / base.circle.radius;

  points.forEach(({ x, y, z }, index) => {
    const u = index % 2;

    positions.push(x * inner, y * inner, z, x, y, z, x * outer, y * outer, z);
    uvs.push(u, 0, u, 0.5, u, 1);
    offsetWeights.push(0, 1, 0);

    if (edges.includes(index)) return;

    const current = index * VERTICES_PER_POINT;
    const next = ((index + 1) % points.length) * VERTICES_PER_POINT;

    for (const strip of [0, 1]) {
      const a = current + strip;
      const b = next + strip;

      indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  });

  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setAttribute(
    "offsetWeight",
    new Float32BufferAttribute(offsetWeights, 1),
  );
  geometry.setIndex(indices);

  return geometry;
}
