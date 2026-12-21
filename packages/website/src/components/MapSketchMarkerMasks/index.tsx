import { alias } from "@blitzkit/core";
import {
  MAP_SKETCH_MARKER_MASK,
  MAP_SKETCH_MARKERS,
} from "../../config/mapSketch";

// The sprites are white with grey shading, so as luminance masks they let a
// marker take its team's color and keep the game's shading
export function MapSketchMarkerMasks() {
  return (
    <defs>
      {MAP_SKETCH_MARKERS.map((marker) => (
        <mask
          id={`${MAP_SKETCH_MARKER_MASK}-${marker}`}
          maskContentUnits="objectBoundingBox"
          key={marker}
        >
          <image
            href={alias("api", `maps/markers/${marker}.webp`)}
            width={1}
            height={1}
          />
        </mask>
      ))}
    </defs>
  );
}
