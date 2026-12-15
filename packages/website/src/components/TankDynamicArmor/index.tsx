import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { memo, useState } from "react";
import {
  DepthTexture,
  LinearSRGBColorSpace,
  NoToneMapping,
  Scene,
  Vector2,
} from "three";
import { RENDER_BACKEND, RenderBackend } from "../../core/three/renderBackend";
import { spacedArmorRenderTarget } from "../PrimaryArmorRenderTarget";
import { PrimaryArmorScene } from "../PrimaryArmorScene";
import { SpacedArmorScene } from "../SpacedArmorScene";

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
  const primaryArmorPortal = createPortal(
    <PrimaryArmorScene />,
    primaryArmorScene,
  );

  // kept across renders, or every render makes another depth texture
  const [renderSize] = useState(() => new Vector2());
  const [newRenderSize] = useState(() => new Vector2());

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
        gl.render(primaryArmorScene, camera);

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
    </>
  );
});
