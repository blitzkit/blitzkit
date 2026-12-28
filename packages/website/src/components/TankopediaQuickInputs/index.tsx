import { HeightIcon, WidthIcon } from "@radix-ui/react-icons";
import type { QuicklimeEvent } from "quicklime";
import { useEffect, useState, type ReactNode } from "react";
import { degToRad, radToDeg } from "three/src/math/MathUtils.js";
import {
  targetModelTransformEvent,
  type ModelTransformEventData,
} from "../../core/blitzkit/modelTransform";
import { useDuelModel } from "../../hooks/useDuelModel";
import { Tankopedia } from "../../stores/tankopedia";
import { limitGunAim } from "../../tankopedia/limitGunAim";
import { DuelSide } from "../../types/duelSide";
import { NumberField } from "../NumberField";
import { SandboxEdge, SandboxEdgeSide } from "../SandboxEdge";
import styles from "./index.module.css";

interface AngleFieldProps {
  /** Degrees */
  value: number;
  /** Receives degrees */
  onCommit(value: number): void;
  children: ReactNode;
}

function AngleField({ children, value, onCommit }: AngleFieldProps) {
  return (
    <NumberField
      autoWidth
      size="minor"
      align="right"
      value={value}
      decimals={1}
      childrenAsSuffix
      onCommit={onCommit}
    >
      {children}
    </NumberField>
  );
}

export function TankopediaQuickInputs() {
  const showControls = Tankopedia.use((state) => state.showControls);

  const tankModelDefinition = useDuelModel(DuelSide.Protagonist);
  const initialTurretPitch =
    tankModelDefinition.initial_turret_rotation?.pitch ?? 0;

  const [transform, setTransform] = useState(targetModelTransformEvent.last!);

  useEffect(() => {
    function handleTransform(event: QuicklimeEvent<ModelTransformEventData>) {
      setTransform(event.data);
    }

    targetModelTransformEvent.on(handleTransform);
    setTransform(targetModelTransformEvent.last!);

    return () => {
      targetModelTransformEvent.off(handleTransform);
    };
  }, []);

  function apply(pitch: number, yaw: number) {
    const [limitedPitch, limitedYaw] = limitGunAim(pitch, yaw);

    targetModelTransformEvent.dispatch({
      pitch: limitedPitch,
      yaw: limitedYaw,
    });
  }

  return (
    <SandboxEdge
      side={SandboxEdgeSide.Left}
      visible={showControls}
      visibleOnFocus
    >
      <div className={styles.fields}>
        <AngleField
          value={radToDeg(transform.yaw)}
          onCommit={(value) => apply(transform.pitch, degToRad(value))}
        >
          <WidthIcon />
        </AngleField>

        <AngleField
          value={radToDeg(transform.pitch) - initialTurretPitch}
          onCommit={(value) =>
            apply(degToRad(value + initialTurretPitch), transform.yaw)
          }
        >
          <HeightIcon />
        </AngleField>
      </div>
    </SandboxEdge>
  );
}
