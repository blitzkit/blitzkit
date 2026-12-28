import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { Maps, MapView, MapViewStage } from "../../stores/maps";

export function MapSandboxFrameLoop() {
  const advance = useThree((state) => state.advance);
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    let request = 0;
    let visible = true;

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });

    function loop(time: number) {
      request = requestAnimationFrame(loop);

      // A covered canvas still intersects, so the minimap view pauses it
      const covered =
        Maps.state.view === MapView.Minimap &&
        Maps.state.viewStage === MapViewStage.Minimap;

      if (!visible || covered) return;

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
