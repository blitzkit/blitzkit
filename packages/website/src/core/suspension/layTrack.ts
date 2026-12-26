import type { TrackLaying } from "@blitzkit/protos";
import { TRACK_CONTACT_DEPTH } from "../../config/suspension";
import { hangSegment, segmentLength } from "./hangSegment";
import {
  HangingSegmentType,
  type HangingSegment,
  type SegmentSupport,
  type SuspensionPoint,
} from "./types";

// Moves the points that sank into wheels on top of them. Returns how deep each was
function pressContacts(
  chain: SuspensionPoint[],
  supports: SegmentSupport[],
  thickness: number,
) {
  const pressures = new Map<number, number>();

  for (const { wheel, points } of supports) {
    const top = wheel.height + wheel.radius + thickness;
    const contact = points.find(
      (point) => top - chain[point].height > TRACK_CONTACT_DEPTH,
    );

    if (contact === undefined) continue;

    // Interleaved wheels can press on the same point, whose first pressure counts
    if (!pressures.has(contact)) {
      pressures.set(contact, top - chain[contact].height);
    }

    chain[contact].position = wheel.position;
    chain[contact].height = top;
  }

  return pressures;
}

// Rests an upper segment, already sagging, on the wheels it sank into
export function layTrack(
  chain: SuspensionPoint[],
  segment: HangingSegment,
  supports: SegmentSupport[],
  thickness: number,
  bendingSag: number,
  laying: TrackLaying,
) {
  const { start, end, points } = segment;
  const pressures = pressContacts(chain, supports, thickness);

  if (pressures.size === 0) return;

  const maxPressure = Math.max(...pressures.values());
  const factor =
    (laying.primary_power *
      maxPressure ** laying.pressure_power *
      bendingSag ** laying.bending_factor) /
    pressures.size ** laying.point_count_power;

  const contacts = points.flatMap((point, index) =>
    pressures.has(point) ? [index] : [],
  );
  const splits = [-1, ...contacts, points.length];

  for (let split = 1; split < splits.length; split++) {
    const from = splits[split - 1];
    const to = splits[split];
    const part = {
      type: HangingSegmentType.Contact,
      start: from === -1 ? start : points[from],
      end: to === points.length ? end : points[to],
      points: points.slice(from + 1, to),
    } satisfies HangingSegment;
    const length = segmentLength(chain, part);

    hangSegment(chain, part, factor * length ** laying.length_power);

    for (const point of part.points) {
      const { position } = chain[point];

      for (const { wheel, points: reachable } of supports) {
        const offset = Math.abs(position - wheel.position);

        if (offset >= wheel.radius || !reachable.includes(point)) continue;

        const rim =
          wheel.height + Math.sqrt(wheel.radius ** 2 - offset ** 2) + thickness;

        chain[point].height = Math.max(chain[point].height, rim);
      }
    }
  }
}
