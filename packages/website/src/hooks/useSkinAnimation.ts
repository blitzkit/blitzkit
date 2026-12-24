import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { sceneChangeEvent } from "../core/three/sceneChange";
import { Tankopedia } from "../stores/tankopedia";
import type { Skin } from "./useSkin";

export function useSkinAnimation(skins: Skin[]) {
  const animate = Tankopedia.use((state) => state.animate);
  // a hidden tab gets no frames, so the first one back carries all that time
  const resumed = useRef(false);

  useEffect(() => {
    function handleVisibilityChange() {
      if (!document.hidden) resumed.current = true;
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useFrame(({ camera }, delta) => {
    // picks up where it paused rather than catching up
    const step = resumed.current ? 0 : delta;

    resumed.current = false;

    if (!animate) return;

    for (const { mixer, particles } of skins) {
      if (mixer === undefined && particles.empty) continue;

      mixer?.update(step);
      particles.update(step, camera);
      invalidate();

      // particles cast no shadows
      if (mixer !== undefined) sceneChangeEvent.dispatch();
    }
  });
}
