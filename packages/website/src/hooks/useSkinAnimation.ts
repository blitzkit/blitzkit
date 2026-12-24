import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { sceneChangeEvent } from "../core/three/sceneChange";
import { Tankopedia } from "../stores/tankopedia";
import type { TextureShifts } from "../three/materialEffects/loader";
import type { Skin } from "./useSkin";

// returns whether shadows moved along
function shiftTextures(shifts: TextureShifts, seconds: number) {
  let hasMovedShadow = false;

  for (const [texture, { speed, movesShadow }] of shifts) {
    texture.offset.addScaledVector(speed, seconds);
    // textures repeat, so it only has to stay precise
    texture.offset.x %= 1;
    texture.offset.y %= 1;

    if (movesShadow) hasMovedShadow = true;
  }

  return hasMovedShadow;
}

export function useSkinAnimation(skins: Skin[], tankShifts: TextureShifts) {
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

    let isMoving = tankShifts.size > 0;
    let hasMovedShadow = shiftTextures(tankShifts, step);

    for (const { mixer, particles, shifts } of skins) {
      if (shifts.size > 0) isMoving = true;
      if (shiftTextures(shifts, step)) hasMovedShadow = true;

      if (mixer === undefined && particles.empty) continue;

      mixer?.update(step);
      particles.update(step, camera);
      isMoving = true;
      hasMovedShadow = true;
    }

    if (isMoving) invalidate();
    if (hasMovedShadow) sceneChangeEvent.dispatch();
  });
}
