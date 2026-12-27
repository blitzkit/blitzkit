import type { Suspension, TrackChainPoint } from "@blitzkit/protos";
import { clamp, maxBy, minBy, sumBy, times } from "lodash-es";
import {
  INITIAL_TRACK_SLACK,
  TRACK_BEND_PER_METER,
  TRACK_GROUND_RISE,
} from "../../config/suspension";
import type { TrackProfile } from "../three/TrackProfile";
import { bendingSag } from "./bendingSag";
import { generateSegmentSupports } from "./generateSegmentSupports";
import { generateSuspensionSegments } from "./generateSuspensionSegments";
import { hangSegment, segmentLength } from "./hangSegment";
import { layTrack } from "./layTrack";
import { projectOnChain } from "./projectOnChain";
import {
  HangingSegmentType,
  type HangingSegment,
  type SegmentSupport,
  type SuspensionPoint,
  type SuspensionWheelPose,
} from "./types";

function clonePoints(points: SuspensionPoint[]) {
  return points.map(({ position, height }) => ({ position, height }));
}

function runsForward(chain: TrackChainPoint[]) {
  const area = sumBy(times(chain.length), (index) => {
    const point = chain[index];
    const next = chain[(index + 1) % chain.length];

    return point.position * next.height - next.position * point.height;
  });

  return area > 0;
}

// Where the mesh runs. The chain's own points can zigzag between the mesh and the
// wheels beneath it, which the client never notices since it spreads them out anew
function straighten(
  chain: TrackChainPoint[],
  segments: HangingSegment[],
  profile: TrackProfile,
) {
  const points = clonePoints(chain);
  const upper = segments.filter(
    ({ type }) => type === HangingSegmentType.Upper,
  );

  for (const segment of segments) hangSegment(points, segment, 0);

  if (upper.length === 0) return points;

  const { start } = upper[0];
  const { end } = upper[upper.length - 1];

  for (let index = start + 1; index < end; index++) {
    points[index].height = profile.heightAt(points[index].position);
  }

  return points;
}

// How far the track runs from the rims of the wheels that carry it
function measureThickness(
  chain: TrackChainPoint[],
  wheels: SuspensionWheelPose[],
) {
  const gaps = chain
    .filter(({ on_wheel }) => on_wheel)
    .map(({ position, height }) =>
      Math.min(
        ...wheels.map((wheel) =>
          Math.abs(
            Math.hypot(position - wheel.position, height - wheel.height) -
              wheel.radius,
          ),
        ),
      ),
    )
    .sort((a, b) => a - b);

  return gaps[Math.floor(gaps.length / 2)];
}

/**
 * One track's chain, rebuilt from the wheels like the client's
 * `SuspensionSystem` does every frame.
 *
 * The client's tracks are only ever pulled by their drive wheel, against the
 * ground, so it keeps one bend for the whole track. Here a hand pulls them
 * anywhere, against the ground by the drive wheel, so every segment has its own slack.
 *
 * TODO: port `SuspensionWheelsSystem`, which moves the wheels over the ground and
 * their points along with them
 * TODO: port the physical suspension's branch of `SuspensionSystem`
 */
export class SuspensionTrack {
  // Along the mesh
  readonly rest: SuspensionPoint[];
  readonly points: SuspensionPoint[];
  readonly segments: HangingSegment[];

  private readonly target: SuspensionPoint[];
  private readonly slacks: number[];
  // Per segment
  private readonly supports: SegmentSupport[][];
  // TODO: read it from the generated chunk like the client
  private readonly thickness: number;

  // Meters along the chain, from where it meets the ground by the drive wheel and
  // back around to there
  private readonly arcs: number[];
  private readonly length: number;
  private grip = 0;

  constructor(
    source: TrackChainPoint[],
    wheels: SuspensionWheelPose[],
    private readonly suspension: Suspension,
    profile: TrackProfile,
  ) {
    const chain = runsForward(source) ? source : source.toReversed();

    this.segments = generateSuspensionSegments(chain);
    this.rest = straighten(chain, this.segments, profile);
    this.points = clonePoints(this.rest);
    this.target = clonePoints(chain);
    this.slacks = this.segments.map(() => INITIAL_TRACK_SLACK);
    this.supports = this.segments.map((segment) =>
      generateSegmentSupports(chain, segment, wheels),
    );
    this.thickness = measureThickness(chain, wheels);

    const isFrontDriven = suspension.bending!.front_drive_wheel;
    const end = isFrontDriven ? maxBy : minBy;
    // Only points on wheels, so that the arcs never wrap around inside a segment
    const carried = chain.filter(({ on_wheel }) => on_wheel);
    const lowest = Math.min(...carried.map(({ height }) => height));
    const ground = carried.filter(
      ({ height }) => height - lowest < TRACK_GROUND_RISE,
    );
    const anchor = chain.indexOf(end(ground, ({ position }) => position)!);

    this.arcs = times(chain.length, () => 0);
    this.length = 0;

    for (let step = 0; step < chain.length; step++) {
      const index = (anchor + step) % chain.length;
      const point = this.rest[index];
      const next = this.rest[(index + 1) % chain.length];

      this.arcs[index] = this.length;
      this.length += Math.hypot(
        next.position - point.position,
        next.height - point.height,
      );
    }

    this.bend();
    this.approach(Infinity);
  }

  // Takes hold of the track at the closest place to a point
  grab(at: SuspensionPoint) {
    const { point, offset } = projectOnChain(this.rest, at);
    const { position, height } = this.rest[point];

    this.grip =
      this.arcs[point] +
      Math.hypot(
        at.position - offset.position - position,
        at.height - offset.height - height,
      );
  }

  // Pulls the track where it is held. Meters are positive when driving forward,
  // which is backward along the chain
  pull(meters: number) {
    const step =
      Math.abs(meters) * this.suspension.bending!.speed * TRACK_BEND_PER_METER;

    this.grip = clamp(this.grip - meters, 0, this.length);

    this.segments.forEach(({ start, points }, index) => {
      const from = this.arcs[start];
      const last = points[points.length - 1];
      const to = this.arcs[last];
      const beforeGrip = clamp((this.grip - from) / (to - from), 0, 1);
      // Taut from the ground by the drive wheel up to the hand, slack past it
      const target = meters > 0 ? beforeGrip : 1 - beforeGrip;
      const slack = this.slacks[index];

      this.slacks[index] = clamp(target, slack - step, slack + step);
    });

    this.bend();
  }

  // Moves the points toward where they were bent to, by a limited distance.
  // Returns whether they are there yet
  approach(maxDistance: number) {
    let arrived = true;

    this.points.forEach((point, index) => {
      const target = this.target[index];
      const position = target.position - point.position;
      const height = target.height - point.height;
      const distance = Math.hypot(position, height);

      if (distance <= maxDistance) {
        point.position = target.position;
        point.height = target.height;

        return;
      }

      const progress = maxDistance / distance;

      point.position += position * progress;
      point.height += height * progress;
      arrived = false;
    });

    return arrived;
  }

  private bend() {
    const { bending, laying } = this.suspension;

    this.segments.forEach((segment, index) => {
      const length = segmentLength(this.target, segment);
      const slack = this.slacks[index];
      const sag = bendingSag(segment.type, length, slack, bending!);

      hangSegment(this.target, segment, sag);

      if (segment.type !== HangingSegmentType.Upper) return;

      layTrack(
        this.target,
        segment,
        this.supports[index],
        this.thickness,
        sag,
        laying!,
      );
    });
  }
}
