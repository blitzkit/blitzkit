import { ContactShadows } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { getNodes } from "../../core/three/nodeLoader";
import { RENDER_BACKEND, RenderBackend } from "../../core/three/renderBackend";
import type { WebGPURenderer } from "../../core/three/nodes";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import {
  TankopediaDisplay,
  TankopediaGraphics,
} from "../../stores/tankopediaPersistent/constants";

const OPTIONS = {
  width: 1.5,
  height: 1.5,
  near: 0,
  far: 1,
  opacity: 2 ** 1,
  blur: 2 ** 1,
  resolution: 2 ** 6,
};

/**
 * drei's ContactShadows, but only redrawn when the scene changes instead of
 * every frame. drei resets its frame count on every render, so re-rendering
 * with frames={1} draws it once more.
 */
export function TankopediaContactShadows() {
  const display = Tankopedia.use((state) => state.loaders.display.loaded);
  const graphics = TankopediaPersistent.use((state) => state.graphics);

  if (
    display === TankopediaDisplay.StaticArmor ||
    graphics === TankopediaGraphics.Low
  ) {
    return null;
  }

  switch (RENDER_BACKEND) {
    case RenderBackend.WebGL: {
      return <ContactShadows frames={1} {...OPTIONS} />;
    }

    case RenderBackend.WebGPU: {
      return <TankopediaContactShadowsNode />;
    }
  }
}

// draws once per render too, like drei's with frames={1}
function TankopediaContactShadowsNode() {
  const shadows = useMemo(() => new (getNodes().ContactShadows)(OPTIONS), []);
  const pending = useRef(true);
  const invalidate = useThree((state) => state.invalidate);

  useEffect(() => {
    pending.current = true;
    invalidate();
  });

  useEffect(() => () => shadows.dispose(), [shadows]);

  useFrame(({ gl, scene }) => {
    if (!pending.current) return;

    pending.current = false;
    shadows.update(gl as unknown as WebGPURenderer, scene);
  });

  return <primitive object={shadows} />;
}
