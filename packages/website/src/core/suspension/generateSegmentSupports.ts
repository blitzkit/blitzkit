import type { TrackChainPoint } from "@blitzkit/protos";
import { minBy, sortBy } from "lodash-es";
import type {
  HangingSegment,
  SegmentSupport,
  SuspensionPoint,
  SuspensionWheelPose,
} from "./types";

function distanceTo(wheel: SuspensionWheelPose, point: SuspensionPoint) {
  return Math.hypot(
    point.position - wheel.position,
    point.height - wheel.height,
  );
}

// Wheels the track already wraps from above, like the drive wheel
function findCarryingWheels(
  chain: TrackChainPoint[],
  wheels: SuspensionWheelPose[],
) {
  const carrying = new Set<SuspensionWheelPose>();

  for (const point of chain) {
    if (!point.on_wheel) continue;

    const nearest = minBy(wheels, (wheel) =>
      Math.max(0, distanceTo(wheel, point) - wheel.radius),
    )!;

    if (point.height > nearest.height) carrying.add(nearest);
  }

  return carrying;
}

// The wheels an upper segment can come to rest on, and the points that can touch
// each, nearest first. The client's `GenerateWheelsClosestUpperPoints`
export function generateSegmentSupports(
  chain: TrackChainPoint[],
  { start, end, points }: HangingSegment,
  wheels: SuspensionWheelPose[],
) {
  const carrying = findCarryingWheels(chain, wheels);

  const min = Math.min(chain[start].position, chain[end].position);
  const max = Math.max(chain[start].position, chain[end].position);
  const margin = (max - min) / (points.length + 1) / 2;

  return wheels
    .filter(
      (wheel) =>
        wheel.movable &&
        !carrying.has(wheel) &&
        wheel.position > min + margin &&
        wheel.position < max - margin,
    )
    .map((wheel) => {
      const reachable = points.filter(
        (point) =>
          Math.abs(chain[point].position - wheel.position) < wheel.radius,
      );

      return {
        wheel,
        points: sortBy(reachable, (point) => distanceTo(wheel, chain[point])),
      } satisfies SegmentSupport;
    });
}
