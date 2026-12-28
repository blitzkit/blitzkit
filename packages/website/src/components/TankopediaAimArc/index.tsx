import { literals } from "@blitzkit/i18n/src/literals";
import { Html, Line } from "@react-three/drei";
import { range, round } from "lodash-es";
import { useMemo } from "react";
import type { Vector3 } from "three";
import { radToDeg } from "three/src/math/MathUtils.js";
import {
  AIM_ARC_COLOR,
  AIM_ARC_FADE,
  AIM_ARC_LINE_WIDTH,
  AIM_ARC_RESOLUTION,
} from "../../config/aimArcs";
import { useStrings } from "../../hooks/useStrings";
import { Code } from "../Code";
import styles from "./index.module.css";

export enum AimArcPlacement {
  Above = "above",
  Below = "below",
  Left = "left",
  Right = "right",
}

interface TankopediaAimArcProps {
  // In radians, from rest
  angle: number;
  // Where the arc is at an angle from rest
  locate: (angle: number) => Vector3;
  placement: AimArcPlacement;
  visible: boolean;
}

export function TankopediaAimArc({
  angle,
  locate,
  placement,
  visible,
}: TankopediaAimArcProps) {
  const strings = useStrings();

  const points = useMemo(() => {
    const segments = Math.ceil(Math.abs(angle) / AIM_ARC_RESOLUTION) + 1;

    return range(segments + 1).map((index) =>
      locate((angle * index) / segments),
    );
  }, [angle, locate]);

  return (
    <>
      <Line
        points={points}
        color={AIM_ARC_COLOR}
        toneMapped={false}
        lineWidth={AIM_ARC_LINE_WIDTH}
        renderOrder={2}
        frustumCulled={false}
        depthTest={false}
        depthWrite={false}
        transparent
        opacity={0}
      />

      <Html
        center
        position={locate(angle / 2)}
        style={{ pointerEvents: "none" }}
      >
        <Code
          className={styles.label}
          size="minor"
          variant="soft"
          data-visible={visible}
          data-placement={placement}
          style={{ transitionDuration: `${visible ? 0 : AIM_ARC_FADE}ms` }}
        >
          {literals(strings.common.units.deg, {
            value: round(radToDeg(angle), 1).toFixed(1),
          })}
        </Code>
      </Html>
    </>
  );
}
