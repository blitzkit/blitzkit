import { literals } from "@blitzkit/i18n";
import { HeightIcon, WidthIcon } from "@radix-ui/react-icons";
import { times } from "lodash-es";
import type { QuicklimeEvent } from "quicklime";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { clamp, degToRad, radToDeg } from "three/src/math/MathUtils.js";
import { FLEXIBILITY_OUTLINE_RESOLUTION } from "../../config/flexibilityToy";
import { applyPitchYawLimits } from "../../core/blitz/applyPitchYawLimits";
import {
  targetModelTransformEvent,
  type ModelTransformEventData,
} from "../../core/blitzkit/modelTransform";
import { useCharacteristics } from "../../hooks/useCharacteristics";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { limitGunAim } from "../../tankopedia/limitGunAim";
import { DuelSide } from "../../types/duelSide";
import { NumberField } from "../NumberField";
import { TankopediaFlexibilityCanvas } from "../TankopediaFlexibilityCanvas";
import {
  TankopediaToyCornerStat,
  TankopediaToyCornerStatPosition,
} from "../TankopediaToyCornerStat";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const ANGLE_COEFFICIENT = 1 / 10;

function mag(x: number) {
  return (1 / Math.PI) * Math.atan(ANGLE_COEFFICIENT * x) + 1 / 2;
}

function magInverse(y: number) {
  return (1 / ANGLE_COEFFICIENT) * Math.tan(Math.PI * y - Math.PI / 2);
}

// Seen from above with the front up and y growing upwards. Positive yaw turns the
// turret to its left
function project(pitch: number, yaw: number) {
  const radius = mag(-radToDeg(pitch));

  return { x: -radius * Math.sin(yaw), y: radius * Math.cos(yaw) };
}

interface AngleFieldProps {
  name: string;
  // degrees
  value: number;
  // receives degrees
  onCommit(value: number): void;
  children: ReactNode;
}

function AngleField({ name, children, value, onCommit }: AngleFieldProps) {
  return (
    <Tooltip tooltip={name} side="bottom">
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
    </Tooltip>
  );
}

export function TankopediaFlexibility() {
  const strings = useStrings();
  const degrees = (value: number) =>
    literals(strings.common.units.deg, { value: value.toFixed(0) });
  const showControls = Tankopedia.use((state) => state.showControls);
  const modelLoaded = Tankopedia.use((state) => state.loaders.model.loaded);

  const models = useDuelModels(DuelSide.Protagonist);
  const characteristics = useCharacteristics(DuelSide.Protagonist);

  const depressionBonus = characteristics.get(
    "_pitch_limit_down_bonus",
  ) as number;
  const elevationBonus = characteristics.get("_pitch_limit_up_bonus") as number;

  // the turret's baked-in mount tilt is folded into displayed pitch values
  const initialTurretPitch = degToRad(
    models.tank.initial_turret_rotation?.pitch ?? 0,
  );

  const [{ pitch, yaw }, setTransform] = useState(
    targetModelTransformEvent.last!,
  );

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

  const aim = useCallback((pitch: number, yaw: number) => {
    const [limitedPitch, limitedYaw] = limitGunAim(pitch, yaw);

    targetModelTransformEvent.dispatch({
      pitch: limitedPitch,
      yaw: limitedYaw,
    });
  }, []);

  const minPitch = limitGunAim(-Math.PI, yaw)[0] - initialTurretPitch;
  const maxPitch = limitGunAim(Math.PI, yaw)[0] - initialTurretPitch;

  const outline = useMemo(() => {
    const gunPitch = models.gun.pitch!;
    const turretYaw = models.turret.yaw;

    let start = -180;
    let end = 180;

    if (turretYaw !== undefined) {
      start = -turretYaw.max;
      end = -turretYaw.min;
    }

    const segments = Math.ceil((end - start) / FLEXIBILITY_OUTLINE_RESOLUTION);

    function trace(pitch: number) {
      return times(segments + 1, (index) => {
        const yaw = degToRad(start + ((end - start) * index) / segments);
        const [limitedPitch] = applyPitchYawLimits(
          pitch,
          yaw,
          gunPitch,
          turretYaw,
          depressionBonus,
          elevationBonus,
        );
        const { x, y } = project(limitedPitch - initialTurretPitch, yaw);

        return `${x} ${-y}`;
      });
    }

    const depression = trace(-Math.PI);
    const elevation = trace(Math.PI);

    if (turretYaw === undefined) {
      return `M ${depression.join(" L ")} Z M ${elevation.join(" L ")} Z`;
    }

    return `M ${[...depression, ...elevation.reverse()].join(" L ")} Z`;
  }, [
    models.gun,
    models.turret,
    depressionBonus,
    elevationBonus,
    initialTurretPitch,
  ]);

  const dot = project(pitch - initialTurretPitch, yaw);

  const aimAt = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const u = event.clientX - rect.left - rect.width / 2;
      const v = event.clientY - rect.top - rect.height / 2;
      const distance = clamp((2 * Math.hypot(u, v)) / rect.width, 0, 1);

      aim(
        degToRad(magInverse(-distance)) + initialTurretPitch,
        Math.atan2(-u, -v),
      );
    },
    [aim, initialTurretPitch],
  );

  const handlePointerDown = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;

      // a focused field commits its text on blur, which would otherwise come
      // after this and undo the aim
      (document.activeElement as HTMLElement).blur();

      event.currentTarget.setPointerCapture(event.pointerId);
      aimAt(event);
    },
    [aimAt],
  );

  // only aims while pressed, since the pointer often crosses the disc on its
  // way over the viewport
  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
      aimAt(event);
    },
    [aimAt],
  );

  return (
    <div className={styles.flexibility} data-visible={showControls}>
      <div className={styles.side}>
        <div className={styles.view}>
          {modelLoaded && <TankopediaFlexibilityCanvas />}

          <div
            className={styles.cone}
            style={{
              background: `conic-gradient(
                at 0 50%,
                transparent,
                transparent ${Math.PI / 2 - maxPitch}rad,
                var(--cyan-a4) ${Math.PI / 2 - maxPitch}rad,
                var(--jade-a4) ${Math.PI / 2 - minPitch}rad,
                transparent ${Math.PI / 2 - minPitch}rad,
                transparent 180deg
              )`,
            }}
          />
        </div>

        <TankopediaToyCornerStat
          label={strings.tanks.toys.flexibility.max}
          value={degrees(radToDeg(maxPitch))}
          position={TankopediaToyCornerStatPosition.TopRight}
        />
        <TankopediaToyCornerStat
          label={strings.tanks.toys.flexibility.min}
          value={degrees(radToDeg(minPitch))}
          position={TankopediaToyCornerStatPosition.BottomRight}
        />
      </div>

      <div
        className={styles.disc}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
      >
        <svg className={styles.limits} viewBox="-1 -1 2 2">
          <path
            fillRule="evenodd"
            fill="var(--gray-a3)"
            stroke="var(--gray-a7)"
            strokeWidth="1px"
            vectorEffect="non-scaling-stroke"
            d={outline}
          />
          <path
            stroke="var(--gray-a9)"
            fill="transparent"
            strokeWidth="1px"
            strokeDasharray="0.5rem 0.5rem"
            vectorEffect="non-scaling-stroke"
            d="M 0.5 0 A 0.5 0.5 0 1 1 -0.5 0 A 0.5 0.5 0 1 1 0.5 0 Z"
          />
        </svg>

        <div
          className={styles.pointer}
          style={{ transform: `translateX(-50%) rotate(${Math.PI - yaw}rad)` }}
        />

        <div
          className={styles.dot}
          style={{
            left: `${50 * (dot.x + 1)}%`,
            bottom: `${50 * (dot.y + 1)}%`,
          }}
        />
      </div>

      <div className={styles.fields}>
        <AngleField
          name={strings.tanks.toys.flexibility.pitch}
          value={radToDeg(pitch - initialTurretPitch)}
          onCommit={(value) => aim(degToRad(value) + initialTurretPitch, yaw)}
        >
          <HeightIcon />
        </AngleField>

        <AngleField
          name={strings.tanks.toys.flexibility.yaw}
          value={radToDeg(yaw)}
          onCommit={(value) => aim(pitch, degToRad(value))}
        >
          <WidthIcon />
        </AngleField>
      </div>
    </div>
  );
}
