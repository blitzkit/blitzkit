import { literals } from "@blitzkit/i18n";
import { HeightIcon, WidthIcon } from "@radix-ui/react-icons";
import type { QuicklimeEvent } from "quicklime";
import {
  useCallback,
  useEffect,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { clamp, degToRad, radToDeg } from "three/src/math/MathUtils.js";
import {
  DEFAULT_PITCH_TRANSITION,
  applyPitchYawLimits,
} from "../../core/blitz/applyPitchYawLimits";
import {
  modelTransformEvent,
  type ModelTransformEventData,
} from "../../core/blitzkit/modelTransform";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useEquipment } from "../../hooks/useEquipment";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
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

function polar(thetaDeg: number, m = 1) {
  const theta = degToRad(thetaDeg);
  return `${m * Math.cos(theta)} ${-m * Math.sin(theta)}`;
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
  const hasImprovedVerticalStabilizer = useEquipment("protagonist", 122);
  const hasDownImprovedVerticalStabilizer = useEquipment("protagonist", 124);

  const models = useDuelModels("protagonist");
  const p = models.gun.pitch!;
  const y = models.turret.yaw;
  const f = p.front;
  const b = p.back;
  const t = p.transition ?? DEFAULT_PITCH_TRANSITION;

  // the turret's baked-in mount tilt is folded into displayed pitch values
  const initialTurretPitch = degToRad(
    models.tank.initial_turret_rotation?.pitch ?? 0,
  );
  const tiltDeg = radToDeg(initialTurretPitch);
  const magTilted = (deg: number) => mag(deg + tiltDeg);

  const [{ pitch, yaw }, setTransform] = useState(modelTransformEvent.last!);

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

  const applyLimits = useCallback(
    (pitch: number, yaw: number) =>
      applyPitchYawLimits(
        pitch,
        yaw,
        p,
        y,
        hasImprovedVerticalStabilizer,
        hasDownImprovedVerticalStabilizer,
      ),
    [p, y, hasImprovedVerticalStabilizer, hasDownImprovedVerticalStabilizer],
  );

  const aim = useCallback(
    (pitch: number, yaw: number) => {
      const [limitedPitch, limitedYaw] = applyLimits(pitch, yaw);

      modelTransformEvent.dispatch({ pitch: limitedPitch, yaw: limitedYaw });
    },
    [applyLimits],
  );

  const minPitch = applyLimits(-Math.PI, yaw)[0] - initialTurretPitch;
  const maxPitch = applyLimits(Math.PI, yaw)[0] - initialTurretPitch;

  function outline(limit: "max" | "min") {
    const m = magTilted(p[limit]);
    let d = "";

    // right
    if (y) {
      d += `M 0 0 L ${polar(90 - y.max, m)}`;
    } else if (b) {
      d += `M ${polar(-90 + b.range / 2 + t, m)}`;
    } else {
      d += `M ${polar(-90, m)}`;
    }
    d += f
      ? `A ${m} ${m} 0 0 0 ${polar(90 - f.range / 2 - t, m)}`
      : `A ${m} ${m} 0 0 0 ${polar(90, m)}`;

    // front
    if (f) {
      const mf = magTilted(f[limit]);
      d += `L ${polar(90 - f.range / 2, mf)}`;
      d += `A ${mf} ${mf} 0 0 0 ${polar(90 + f.range / 2, mf)}`;
    }

    // left
    d += f ? `L ${polar(90 + f.range / 2 + t, m)}` : `L ${polar(90, m)}`;
    if (y) {
      d += `A ${m} ${m} 0 0 0 ${polar(90 - y.min, m)}`;
    } else if (b) {
      d += `A ${m} ${m} 0 0 0 ${polar(-90 - b.range / 2 - t, m)}`;
    } else {
      d += `A ${m} ${m} 0 0 0 ${polar(-90, m)}`;
    }

    // back
    if (!y && b) {
      const mb = magTilted(b[limit]);
      d += `L ${polar(-90 - b.range / 2, mb)}`;
      d += `A ${mb} ${mb} 0 0 0 ${polar(-90 + b.range / 2, mb)}`;
    }

    return `${d}Z`;
  }

  const path = outline("max") + outline("min");

  const r = mag(radToDeg(-(pitch - initialTurretPitch)));
  const dotX = r * Math.sin(yaw);
  const dotY = r * Math.cos(yaw);

  const aimAt = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const u = event.clientX - rect.left - rect.width / 2;
      const v = event.clientY - rect.top - rect.height / 2;
      const distance = clamp((2 * Math.hypot(u, v)) / rect.width, 0, 1);

      aim(
        degToRad(magInverse(-distance)) + initialTurretPitch,
        Math.atan2(u, -v),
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
            d={path}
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
          style={{ transform: `translateX(-50%) rotate(${yaw + Math.PI}rad)` }}
        />

        <div
          className={styles.dot}
          style={{
            left: `${50 * (dotX + 1)}%`,
            bottom: `${50 * (dotY + 1)}%`,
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
