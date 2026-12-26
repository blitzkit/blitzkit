import { normalizeAngleRad } from "@blitzkit/core";
import { times } from "lodash-es";
import type { BufferGeometry } from "three";
import { lerp } from "three/src/math/MathUtils.js";
import {
  projectOnChain,
  type ChainProjection,
} from "../suspension/projectOnChain";
import type { SuspensionTrack } from "../suspension/SuspensionTrack";
import type { HangingSegment, SuspensionPoint } from "../suspension/types";
import { sliceGeometry } from "./sliceGeometry";

// Where a vertex is fixed on the chain at rest
interface Binding extends ChainProjection {
  angle: number;
  normalPosition: number;
  normalHeight: number;
  // How far along its hanging segment it is, from 0 to 1
  hanging?: { segment: HangingSegment; along: number };
}

interface SegmentPath {
  // Indices into the chain
  path: number[];
  distances: number[];
}

type ChainPlace = Pick<ChainProjection, "point" | "next" | "progress">;

function tangentAngles(chain: SuspensionPoint[]) {
  return chain.map((_, index) => {
    const previous = chain[(index + chain.length - 1) % chain.length];
    const next = chain[(index + 1) % chain.length];

    return Math.atan2(
      next.height - previous.height,
      next.position - previous.position,
    );
  });
}

function angleAt(angles: number[], { point, next, progress }: ChainPlace) {
  return (
    angles[point] + normalizeAngleRad(angles[next] - angles[point]) * progress
  );
}

// Meters from the start of a segment to each of its points and its end
function measureSegment(
  chain: SuspensionPoint[],
  { start, end, points }: HangingSegment,
) {
  const path = [start, ...points, end];
  const distances = [0];

  for (let index = 1; index < path.length; index++) {
    const from = chain[path[index - 1]];
    const to = chain[path[index]];
    const step = Math.hypot(
      to.position - from.position,
      to.height - from.height,
    );

    distances.push(distances[index - 1] + step);
  }

  return { path, distances } satisfies SegmentPath;
}

function bindHanging(
  { point, progress }: ChainPlace,
  segments: HangingSegment[],
  paths: Map<HangingSegment, SegmentPath>,
) {
  const segment = segments.find(
    ({ start, points }) => start === point || points.includes(point),
  );

  if (segment === undefined) return undefined;

  const { path, distances } = paths.get(segment)!;
  const index = path.indexOf(point);
  const distance = lerp(distances[index], distances[index + 1], progress);

  return { segment, along: distance / distances[distances.length - 1] };
}

function placeAlong({ path, distances }: SegmentPath, along: number) {
  const distance = along * distances[distances.length - 1];
  let index = 0;

  while (index < path.length - 2 && distances[index + 1] < distance) index++;

  const from = distances[index];
  const to = distances[index + 1];

  return {
    point: path[index],
    next: path[index + 1],
    progress: (distance - from) / (to - from),
  } satisfies ChainPlace;
}

function bindVertex(
  geometry: BufferGeometry,
  vertex: number,
  { rest: chain, segments }: SuspensionTrack,
  angles: number[],
  paths: Map<HangingSegment, SegmentPath>,
) {
  const { position: positions, normal: normals } = geometry.attributes;
  // The model faces -Z
  const position = -positions.getZ(vertex);
  const height = positions.getY(vertex);

  const projection = projectOnChain(chain, { position, height });

  return {
    ...projection,

    angle: angleAt(angles, projection),
    hanging: bindHanging(projection, segments, paths),
    normalPosition: -normals.getZ(vertex),
    normalHeight: normals.getY(vertex),
  } satisfies Binding;
}

/**
 * Bends a track's mesh along its chain. The points of a hanging segment slide along
 * it as wheels touch it, so the mesh keeps its distance along the segment instead,
 * like the client's texture does.
 *
 * TODO: port `TrackChunkGenerator` and `SuspensionTrackSystem`, which draw a piece
 * of the mesh between every two points of the chain instead
 */
export class TrackDeformer {
  readonly geometry: BufferGeometry;

  private readonly bindings: Binding[];

  // The mesh has to be in the space of the tank
  constructor(
    mesh: BufferGeometry,
    private readonly track: SuspensionTrack,
  ) {
    const planes = track.segments
      .flatMap(({ start, end, points }) => [start, ...points, end])
      .map((point) => -track.rest[point].position)
      .sort((a, b) => a - b);

    this.geometry = sliceGeometry(mesh, planes);

    const angles = tangentAngles(track.rest);
    const paths = this.measureSegments(track.rest);

    this.bindings = times(this.geometry.attributes.position.count, (vertex) =>
      bindVertex(this.geometry, vertex, track, angles, paths),
    );
  }

  deform() {
    const { points } = this.track;
    const { position: positions, normal: normals } = this.geometry.attributes;
    const angles = tangentAngles(points);
    const paths = this.measureSegments(points);

    this.bindings.forEach((binding, vertex) => {
      const { offset, hanging } = binding;
      let place: ChainPlace = binding;

      if (hanging !== undefined) {
        place = placeAlong(paths.get(hanging.segment)!, hanging.along);
      }

      const { point, next, progress } = place;
      const turn = angleAt(angles, place) - binding.angle;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const position =
        lerp(points[point].position, points[next].position, progress) +
        offset.position * cos -
        offset.height * sin;
      const height =
        lerp(points[point].height, points[next].height, progress) +
        offset.position * sin +
        offset.height * cos;

      positions.setY(vertex, height);
      positions.setZ(vertex, -position);
      normals.setY(
        vertex,
        binding.normalPosition * sin + binding.normalHeight * cos,
      );
      normals.setZ(
        vertex,
        binding.normalHeight * sin - binding.normalPosition * cos,
      );
    });
  }

  private measureSegments(chain: SuspensionPoint[]) {
    return new Map(
      this.track.segments.map((segment) => [
        segment,
        measureSegment(chain, segment),
      ]),
    );
  }
}
