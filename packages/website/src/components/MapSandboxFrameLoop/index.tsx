import { useThree } from "@react-three/fiber";
import { useEffect, type RefObject } from "react";
import type { MapViewFlight } from "../../core/maps/viewFlight";
import { Maps, MapViewStage } from "../../stores/maps";

interface MapSandboxFrameLoopProps {
  flight: MapViewFlight;
  board: RefObject<HTMLDivElement | null>;
}

export function MapSandboxFrameLoop({
  flight,
  board,
}: MapSandboxFrameLoopProps) {
  const advance = useThree((state) => state.advance);
  const canvas = useThree((state) => state.gl.domElement);

  useEffect(() => {
    let request = 0;
    let visible = true;
    let lastTime = performance.now();
    let heldPose: string | null = null;

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });

    // What a frame lined up with the 2D map depends on
    function linedUpPose() {
      const rect = board.current!.getBoundingClientRect();

      return [
        canvas.width,
        canvas.height,
        rect.left,
        rect.top,
        rect.width,
      ].join("-");
    }

    function loop(time: number) {
      const delta = (time - lastTime) / 1000;

      request = requestAnimationFrame(loop);
      lastTime = time;

      if (!visible) return;

      flight.update(Maps.state.view, delta);

      if (flight.stage !== Maps.state.viewStage) {
        Maps.mutate((draft) => {
          draft.viewStage = flight.stage;
        });
      }

      // A covered canvas still intersects, so the minimap view pauses it
      if (flight.stage === MapViewStage.Minimap) return;

      let pose: string | null = null;

      if (flight.stage === MapViewStage.Fade) {
        pose = linedUpPose();

        // The whole map is in view here, which is the slowest it gets to draw,
        // so the 2D map fades over a single frame
        if (pose === heldPose) return;
      }

      heldPose = pose;
      advance(time / 1000);
    }

    observer.observe(canvas);
    request = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
    };
  }, [advance, canvas, flight, board]);

  return null;
}
