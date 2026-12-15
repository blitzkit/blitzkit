import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useState } from "react";
import {
  DepthTexture,
  LinearSRGBColorSpace,
  NoToneMapping,
  Scene,
  Vector2,
} from "three";
import { resolveArmorShotParameters } from "../../core/blitzkit/armorShot";
import { getNodes } from "../../core/three/nodeLoader";
import type { WebGPURenderer } from "../../core/three/nodes";
import { RENDER_BACKEND, RenderBackend } from "../../core/three/renderBackend";
import { useGraphicsFeature } from "../../hooks/useGraphicsFeature";
import { GraphicsFeature } from "../../stores/graphicsFeatures";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { transitionEvent } from "../Lighting";
import { spacedArmorRenderTarget } from "../PrimaryArmorRenderTarget";
import { PrimaryArmorScene } from "../PrimaryArmorScene";
import {
  HIGHLIGHT_MODE_INDICES,
  armorBlending,
} from "../PrimaryArmorSceneComponent";
import { SpacedArmorScene } from "../SpacedArmorScene";
import { TankDynamicArmorAimPoint } from "../TankDynamicArmorAimPoint";

function createArmorTracer() {
  switch (RENDER_BACKEND) {
    case RenderBackend.WebGL: {
      return null;
    }

    case RenderBackend.WebGPU: {
      const { ArmorTracer } = getNodes();

      return new ArmorTracer(armorBlending);
    }
  }
}

export const TankDynamicArmor = memo(() => {
  const rootScene = useThree((state) => state.scene);
  const [spacedArmorScene] = useState(() => new Scene());
  const [primaryArmorScene] = useState(() => {
    const primaryArmorScene = new Scene();
    primaryArmorScene.fog = rootScene.fog;

    return primaryArmorScene;
  });
  const spacedArmorPortal = createPortal(
    <SpacedArmorScene scene={spacedArmorScene} />,
    spacedArmorScene,
  );
  const rayTraced = useGraphicsFeature(GraphicsFeature.RayTracedArmor);
  const aimPoint = useGraphicsFeature(GraphicsFeature.AimPointPenetration);
  const [tracer] = useState(createArmorTracer);
  const primaryArmorPortal = createPortal(
    <PrimaryArmorScene />,
    primaryArmorScene,
  );

  // kept across renders, or every render makes another depth texture
  const [renderSize] = useState(() => new Vector2());
  const [newRenderSize] = useState(() => new Vector2());

  useEffect(() => () => tracer?.dispose(), [tracer]);

  useFrame(({ gl, camera, scene }) => {
    // the tracer reads the plates themselves, not this pass
    if (!rayTraced) {
      gl.getSize(newRenderSize).multiplyScalar(gl.getPixelRatio());

      if (!newRenderSize.equals(renderSize)) {
        renderSize.copy(newRenderSize);
        spacedArmorRenderTarget.depthTexture?.dispose();

        const depthTexture = new DepthTexture(renderSize.x, renderSize.y);

        spacedArmorRenderTarget.depthTexture = depthTexture;
      }

      spacedArmorRenderTarget.setSize(renderSize.x, renderSize.y);
      gl.setRenderTarget(spacedArmorRenderTarget);
      gl.render(spacedArmorScene, camera);
    }

    gl.autoClear = false;

    gl.setRenderTarget(null);
    gl.render(scene, camera);

    switch (RENDER_BACKEND) {
      case RenderBackend.WebGL: {
        gl.clearDepth();
        gl.render(primaryArmorScene, camera);
        break;
      }

      /**
       * The GLSL armor writes its colors as they are, after the scene's tone
       * mapping and sRGB encoding. WebGPU does those for a whole frame at the
       * end of each render, so this render goes straight to the canvas
       * without them, blending onto the already encoded scene the same way.
       */
      case RenderBackend.WebGPU: {
        const toneMapping = gl.toneMapping;
        const outputColorSpace = gl.outputColorSpace;

        gl.toneMapping = NoToneMapping;
        gl.outputColorSpace = LinearSRGBColorSpace;

        // the canvas's own depth now, not the tone mapping target's
        gl.clearDepth();

        if (rayTraced) {
          const renderer = gl as unknown as WebGPURenderer;
          const persistent = TankopediaPersistent.state;
          const display = {
            highlightMode: HIGHLIGHT_MODE_INDICES.get(
              persistent.highlightMode,
            )!,
            inverted: persistent.invertedHighlight,
            opaque: persistent.opaque,
            opacity: transitionEvent.last!,
          };

          // TODO: port the wireframe look
          tracer!.update(spacedArmorScene);
          tracer!.trace(
            renderer,
            camera,
            resolveArmorShotParameters(),
            display,
          );
          tracer!.render(renderer);
        } else {
          gl.render(primaryArmorScene, camera);
        }

        gl.toneMapping = toneMapping;
        gl.outputColorSpace = outputColorSpace;
        break;
      }
    }

    gl.autoClear = true;
  }, 1);

  return (
    <>
      {spacedArmorPortal}
      {primaryArmorPortal}

      {aimPoint && tracer !== null && (
        <TankDynamicArmorAimPoint scene={spacedArmorScene} tracer={tracer} />
      )}
    </>
  );
});
