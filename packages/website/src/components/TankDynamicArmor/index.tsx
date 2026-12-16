import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useState } from "react";
import { DepthTexture, Scene, Vector2 } from "three";
import { getNodes } from "../../core/three/nodeLoader";
import type { WebGPURenderer } from "../../core/three/nodes";
import { RENDER_BACKEND, RenderBackend } from "../../core/three/renderBackend";
import { spacedArmorRenderTarget } from "../PrimaryArmorRenderTarget";
import { PrimaryArmorScene } from "../PrimaryArmorScene";
import { SpacedArmorScene } from "../SpacedArmorScene";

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
  const primaryArmorPortal = createPortal(
    <PrimaryArmorScene />,
    primaryArmorScene,
  );

  // kept across renders, or every render makes another depth texture
  const [renderSize] = useState(() => new Vector2());
  const [newRenderSize] = useState(() => new Vector2());

  useEffect(() => () => armorCompositor?.dispose(), [armorCompositor]);

  useFrame(({ gl, camera, scene }) => {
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
        armorCompositor!.render(
          gl as unknown as WebGPURenderer,
          primaryArmorScene,
          camera,
        );
        break;
      }
    }

    gl.autoClear = true;
  }, 1);

  return (
    <>
      {spacedArmorPortal}
      {primaryArmorPortal}
    </>
  );
});
