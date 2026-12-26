import { createPortal, useFrame, useThree } from "@react-three/fiber";
import { memo, useState } from "react";
import { Scene } from "three";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import type { ThicknessRange } from "../../types/tankArmor";
import { TankArmorScene } from "../TankArmorScene";

interface TankStaticArmorProps {
  thicknessRange: ThicknessRange;
  thicknessCoefficient: number;
  hasModules: boolean;
}

export const TankStaticArmor = memo<TankStaticArmorProps>(
  ({ thicknessRange, thicknessCoefficient, hasModules }) => {
    const rootScene = useThree((state) => state.scene);
    const [armorScene] = useState(() => {
      const armorScene = new Scene();
      armorScene.fog = rootScene.fog;

      return armorScene;
    });
    const armorPortal = createPortal(
      <TankArmorScene
        tab={TankopediaSandboxTab.StaticArmor}
        thicknessRange={thicknessRange}
        thicknessCoefficient={thicknessCoefficient}
        hasModules={hasModules}
      />,
      armorScene,
    );

    useFrame(({ gl, camera, scene }) => {
      const { color } = gl.state.buffers;

      gl.autoClear = false;

      gl.render(scene, camera);

      // lays down only the armor's depth first, so that just its frontmost
      // surface blends with the tank; the lock keeps materials from turning
      // color writes back on
      gl.clearDepth();
      color.setMask(false);
      color.setLocked(true);
      gl.render(armorScene, camera);

      color.setLocked(false);
      color.setMask(true);
      gl.render(armorScene, camera);

      gl.autoClear = true;
    }, 1);

    return armorPortal;
  },
);
