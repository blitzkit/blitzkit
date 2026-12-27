import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback } from "react";
import { bindPointerDrag } from "../core/bindPointerDrag";
import { trackGrabEvent } from "../core/blitzkit/trackGrab";
import { trackScrollEvents } from "../core/blitzkit/trackScroll";
import { motionDrag } from "../core/three/motionDrag";
import { trackMotion } from "../core/three/trackMotion";
import { Tankopedia } from "../stores/tankopedia";
import { TankopediaSandboxTab } from "../stores/tankopediaPersistent/constants";
import type { TrackSide } from "../types/trackSide";

// Press handler for the track meshes of a side, or of both, which scroll when
// dragged
export function useTrackDrag() {
  const get = useThree((state) => state.get);

  return useCallback(
    (event: ThreeEvent<PointerEvent>, side?: TrackSide) => {
      // Tracks only scroll while looking at the model, not the armor
      if (Tankopedia.state.loaders.tab.loaded !== TankopediaSandboxTab.Model) {
        return;
      }

      event.stopPropagation();

      const motion = trackMotion(event);

      if (motion === null) return;

      if (side !== undefined) {
        const { y, z } = event.object.worldToLocal(event.point.clone());
        // The model faces -Z
        const point = { position: -z, height: y };

        trackGrabEvent.dispatch({ side, point });
      }

      const scrollEvents =
        side === undefined
          ? [...trackScrollEvents.values()]
          : [trackScrollEvents.get(side)!];
      const { camera, gl } = get();
      const drag = motionDrag(camera, gl.domElement, event.point, motion);

      bindPointerDrag(event, (delta) => {
        const scroll = drag(delta);

        for (const scrollEvent of scrollEvents) {
          scrollEvent.dispatch(scrollEvent.last! + scroll);
        }
      });
    },
    [get],
  );
}
