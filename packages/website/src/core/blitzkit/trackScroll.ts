import { Quicklime } from "quicklime";
import { TrackSide } from "../../types/trackSide";

// how far the track textures of each side were scrolled in total, in texture
// heights
export const trackScrollEvents = new Map([
  [TrackSide.Left, new Quicklime<number>(0)],
  [TrackSide.Right, new Quicklime<number>(0)],
]);
