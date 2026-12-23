import { HeightIcon, WidthIcon } from "@radix-ui/react-icons";
import type { QuicklimeEvent } from "quicklime";
import { useEffect, useState, type ReactNode } from "react";
import { degToRad, radToDeg } from "three/src/math/MathUtils.js";
import { applyPitchYawLimits } from "../../core/blitz/applyPitchYawLimits";
import {
  modelTransformEvent,
  type ModelTransformEventData,
} from "../../core/blitzkit/modelTransform";
import { useDuelModel } from "../../hooks/useDuelModel";
import { useEquipment } from "../../hooks/useEquipment";
import { usePitchLimits } from "../../hooks/usePitchLimits";
import { Tankopedia } from "../../stores/tankopedia";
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
  const protagonist = Tankopedia.use((state) => state.protagonist);
  const showControls = Tankopedia.use((state) => state.showControls);

  const tankModelDefinition = useDuelModel("protagonist");
  const turretModelDefinition = tankModelDefinition.turrets[protagonist.turret];
  const pitchLimits = usePitchLimits("protagonist");
  const initialTurretPitch =
    tankModelDefinition.initial_turret_rotation?.pitch ?? 0;

  const hasImprovedVerticalStabilizer = useEquipment("protagonist", 122);
  const hasDownImprovedVerticalStabilizer = useEquipment("protagonist", 124);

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
    const [limitedPitch, limitedYaw] = applyPitchYawLimits(
      pitch,
      yaw,
      pitchLimits,
      turretModelDefinition.yaw,
      hasImprovedVerticalStabilizer,
      hasDownImprovedVerticalStabilizer,
    );

    modelTransformEvent.dispatch({ pitch: limitedPitch, yaw: limitedYaw });
  }

  return (
    <div className={styles["quick-inputs"]} data-visible={showControls}>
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
  );
}
