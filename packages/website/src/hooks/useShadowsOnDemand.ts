import { invalidate, useThree } from "@react-three/fiber";
import { useCallback, useEffect } from "react";
import {
  BackSide,
  DoubleSide,
  FrontSide,
  LightShadow,
  Material,
  Mesh,
  type Side,
} from "three";
import { RENDER_BACKEND, RenderBackend } from "../core/three/renderBackend";
import { useOnSceneChange } from "./useOnSceneChange";

/**
 * WebGLShadowMap draws the far side of a material into shadow maps, so a lit
 * surface is tested against the back of its own plate. WebGPURenderer draws
 * the material's own side, testing a surface against itself, which stripes
 * every lit face with shadow acne. This mirrors the WebGL rule.
 */
const SHADOW_SIDES = new Map<Side, Side>([
  [FrontSide, BackSide],
  [BackSide, FrontSide],
  [DoubleSide, DoubleSide],
]);

function mirrorShadowSide(material: Material) {
  if (material.shadowSide !== null) return;

  material.shadowSide = SHADOW_SIDES.get(material.side)!;
}

// shadow maps only re-render when the scene changes, not every frame
export function useShadowsOnDemand() {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    // WebGPU has no renderer wide switch, each light's shadow has its own
    if (RENDER_BACKEND !== RenderBackend.WebGL) return;

    gl.shadowMap.autoUpdate = false;

    return () => {
      gl.shadowMap.autoUpdate = true;
    };
  }, [gl]);

  const handleSceneChange = useCallback(() => {
    switch (RENDER_BACKEND) {
      case RenderBackend.WebGL: {
        gl.shadowMap.needsUpdate = true;
        break;
      }

      case RenderBackend.WebGPU: {
        scene.traverse((object) => {
          if (object instanceof Mesh) {
            if (Array.isArray(object.material)) {
              object.material.forEach(mirrorShadowSide);
            } else {
              mirrorShadowSide(object.material);
            }

            return;
          }

          if (
            !("shadow" in object) ||
            !(object.shadow instanceof LightShadow)
          ) {
            return;
          }

          object.shadow.autoUpdate = false;
          object.shadow.needsUpdate = true;
        });
        break;
      }
    }

    invalidate();
  }, [gl, scene]);

  useOnSceneChange(handleSceneChange);
}
