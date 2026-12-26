import { useThree, type ThreeEvent } from "@react-three/fiber";
import { useCallback } from "react";
import { bindPointerDrag } from "../core/bindPointerDrag";
import { trackScrollEvents } from "../core/blitzkit/trackScroll";
import { motionDrag } from "../core/three/motionDrag";
import { trackMotion } from "../core/three/trackMotion";
import { Tankopedia } from "../stores/tankopedia";
import { TankopediaSandboxTab } from "../stores/tankopediaPersistent/constants";

// Press handler for the track meshes, which scroll when dragged
export function useTrackDrag() {
  const get = useThree((state) => state.get);

  return useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      // Tracks only scroll while looking at the model, not the armor
      if (Tankopedia.state.loaders.tab.loaded !== TankopediaSandboxTab.Model) {
        return;
      }

      event.stopPropagation();

      const { camera, gl } = get();
      const motion = trackMotion(event);
      const drag = motionDrag(camera, gl.domElement, event.point, motion);

      bindPointerDrag(event, (delta) => {
        const scroll = drag(delta);

        for (const scrollEvent of trackScrollEvents.values()) {
          scrollEvent.dispatch(scrollEvent.last! + scroll);
        }
      });
    },
    [get],
  );
}
