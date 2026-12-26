import type { TrackBending } from "@blitzkit/protos";
import { HangingSegmentType } from "./types";

// Slack goes from 0 when taut to 1
export function bendingSag(
  type: HangingSegmentType,
  length: number,
  slack: number,
  bending: TrackBending,
) {
  const reach = length ** bending.length_power;

  switch (type) {
    case HangingSegmentType.Upper: {
      return (bending.upper_min + slack * bending.upper_factor) * reach;
    }

    case HangingSegmentType.Front: {
      return slack * bending.front_factor * reach;
    }

    case HangingSegmentType.Back: {
      return slack * bending.back_factor * reach;
    }

    case HangingSegmentType.Contact: {
      throw new Error("Segments between contacts sag by the laying info");
    }
  }
}
