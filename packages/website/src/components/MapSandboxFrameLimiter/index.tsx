import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { MAP_FRAME_RATE } from "../../config/maps";
import { Maps, MapView, MapViewStage } from "../../stores/maps";

const FRAME_INTERVAL = 1000 / MAP_FRAME_RATE;

export function MapSandboxFrameLimiter() {
  const advance = useThree((state) => state.advance);
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    let request = 0;
    let last = 0;
    let visible = true;

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });

    function loop(time: number) {
      request = requestAnimationFrame(loop);

      const elapsed = time - last;

      // A covered canvas still intersects, so the minimap view pauses it
      const covered =
        Maps.state.view === MapView.Minimap &&
        Maps.state.viewStage === MapViewStage.Minimap;

      if (!visible || covered || elapsed < FRAME_INTERVAL) {
        return;
      }

      last = time - (elapsed % FRAME_INTERVAL);
      advance(time / 1000);
    }

    observer.observe(canvas);
    request = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
    };
  }, [advance, canvas]);

  return null;
}
