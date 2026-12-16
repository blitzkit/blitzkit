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

function createArmorCompositor(gl: WebGPURenderer) {
  switch (RENDER_BACKEND) {
    case RenderBackend.WebGL: {
      return null;
    }

    case RenderBackend.WebGPU: {
      return new (getNodes().ArmorCompositor)(gl);
    }
  }
}

export const TankDynamicArmor = memo(() => {
  const rootScene = useThree((state) => state.scene);
  const gl = useThree((state) => state.gl) as unknown as WebGPURenderer;
  const [armorCompositor] = useState(() => createArmorCompositor(gl));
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
  useEffect(() => () => armorCompositor?.dispose(), [armorCompositor]);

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

      case RenderBackend.WebGPU: {
        if (!rayTraced) {
          armorCompositor!.render(
            gl as unknown as WebGPURenderer,
            primaryArmorScene,
            camera,
          );
          break;
        }

        const renderer = gl as unknown as WebGPURenderer;
        const persistent = TankopediaPersistent.state;
        const display = {
          highlightMode: HIGHLIGHT_MODE_INDICES.get(persistent.highlightMode)!,
          inverted: persistent.invertedHighlight,
          opaque: persistent.opaque,
          opacity: transitionEvent.last!,
        };
        const toneMapping = gl.toneMapping;
        const outputColorSpace = gl.outputColorSpace;

        // its quad blends onto the encoded scene, like ArmorCompositor's
        gl.toneMapping = NoToneMapping;
        gl.outputColorSpace = LinearSRGBColorSpace;

        // TODO: port the wireframe look
        tracer!.update(spacedArmorScene);
        tracer!.trace(renderer, camera, resolveArmorShotParameters(), display);
        tracer!.render(renderer);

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
