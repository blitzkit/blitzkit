import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { memo, useState } from "react";
import { DepthTexture, Scene, Vector2 } from "three";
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

    gl.clearDepth();
    gl.render(primaryArmorScene, camera);

    gl.autoClear = true;
  }, 1);

  return (
    <>
      {spacedArmorPortal}
      {primaryArmorPortal}
    </>
  );
});
