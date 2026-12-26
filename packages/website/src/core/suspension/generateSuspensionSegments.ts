import type { TrackChainPoint } from "@blitzkit/protos";
import { TRACK_GROUND_RISE } from "../../config/suspension";
import { HangingSegmentType, type HangingSegment } from "./types";

// Groups the points no wheel carries by the span they hang in. The chain has to
// run forward along the ground
export function generateSuspensionSegments(chain: TrackChainPoint[]) {
  const segments: HangingSegment[] = [];

  for (let start = 0; start < chain.length; start++) {
    if (!chain[start].on_wheel) continue;

    const points: number[] = [];
    let end = (start + 1) % chain.length;

    while (!chain[end].on_wheel) {
      points.push(end);
      end = (end + 1) % chain.length;
    }

    if (points.length === 0) continue;

    const rise = chain[end].height - chain[start].height;

    let type: HangingSegmentType;

    if (chain[end].position < chain[start].position) {
      type = HangingSegmentType.Upper;
    } else if (Math.abs(rise) < TRACK_GROUND_RISE) {
      // Lies on the ground between two road wheels
      continue;
    } else if (rise > 0) {
      type = HangingSegmentType.Front;
    } else {
      type = HangingSegmentType.Back;
    }

    segments.push({ type, start, end, points });
  }

  return segments;
}
