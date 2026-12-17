import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { memo, useRef, useState } from "react";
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

  const renderSize = useRef(new Vector2());
  const newRenderSize = useRef(new Vector2());

  useFrame(({ gl, camera, scene }) => {
    gl.getSize(newRenderSize.current).multiplyScalar(gl.getPixelRatio());

    if (!newRenderSize.current.equals(renderSize.current)) {
      renderSize.current.copy(newRenderSize.current);
      spacedArmorRenderTarget.depthTexture?.dispose();

      spacedArmorRenderTarget.depthTexture = new DepthTexture(
        renderSize.current.x,
        renderSize.current.y,
      );
    }

    spacedArmorRenderTarget.setSize(renderSize.current.x, renderSize.current.y);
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
