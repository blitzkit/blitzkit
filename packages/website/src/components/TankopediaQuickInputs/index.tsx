import { HeightIcon, WidthIcon } from "@radix-ui/react-icons";
import type { QuicklimeEvent } from "quicklime";
import { useEffect, useState, type ReactNode } from "react";
import { degToRad, radToDeg } from "three/src/math/MathUtils.js";
import {
  modelTransformEvent,
  type ModelTransformEventData,
} from "../../core/blitzkit/modelTransform";
import { useDuelModel } from "../../hooks/useDuelModel";
import { Tankopedia } from "../../stores/tankopedia";
import { limitGunAim } from "../../tankopedia/limitGunAim";
import { DuelSide } from "../../types/duelSide";
import { NumberField } from "../NumberField";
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

  const [transform, setTransform] = useState(modelTransformEvent.last!);

  useEffect(() => {
    function handleTransform(event: QuicklimeEvent<ModelTransformEventData>) {
      setTransform(event.data);
    }

    modelTransformEvent.on(handleTransform);
    setTransform(modelTransformEvent.last!);

    return () => {
      modelTransformEvent.off(handleTransform);
    };
  }, []);

  function apply(pitch: number, yaw: number) {
    const [limitedPitch, limitedYaw] = limitGunAim(pitch, yaw);

    modelTransformEvent.dispatch({ pitch: limitedPitch, yaw: limitedYaw });
  }

  return (
    <div className={styles["quick-inputs"]} data-visible={showControls}>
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
    </div>
  );
}
