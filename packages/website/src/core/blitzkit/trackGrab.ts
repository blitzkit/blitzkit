import { Quicklime } from "quicklime";
import type { TrackSide } from "../../types/trackSide";
import type { SuspensionPoint } from "../suspension/types";

export interface TrackGrab {
  side: TrackSide;
  point: SuspensionPoint;
}

// where a track was pressed to drag it
export const trackGrabEvent = new Quicklime<TrackGrab | null>(null);
