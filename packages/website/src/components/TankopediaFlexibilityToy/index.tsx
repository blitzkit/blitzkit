import { literals } from "@blitzkit/i18n";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { clamp, degToRad, radToDeg } from "three/src/math/MathUtils.js";
import {
  DEFAULT_PITCH_TRANSITION,
  applyPitchYawLimits,
} from "../../core/blitz/applyPitchYawLimits";
import { modelTransformEvent } from "../../core/blitzkit/modelTransform";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useEquipment } from "../../hooks/useEquipment";
import { usePitchLimits } from "../../hooks/usePitchLimits";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaFlexibilityCanvas } from "../TankopediaFlexibilityCanvas";
import {
  TankopediaToyCornerStat,
  TankopediaToyCornerStatPosition,
} from "../TankopediaToyCornerStat";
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

export function TankopediaFlexibilityToy() {
  const strings = useStrings();
  const degrees = (value: number) =>
    literals(strings.common.units.deg, { value: value.toFixed(0) });
  const protagonist = useDuelModules("protagonist");
  const modelRequested = Tankopedia.use(
    (state) => state.loaders.model.requested,
  );
  const hasImprovedVerticalStabilizer = useEquipment("protagonist", 122);
  const hasDownImprovedVerticalStabilizer = useEquipment("protagonist", 124);

  const models = useDuelModels("protagonist");
  const p = usePitchLimits("protagonist");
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

  const defaultMin = -degToRad(f?.max ?? p.max) - initialTurretPitch;
  const defaultMax = -degToRad(f?.min ?? p.min) - initialTurretPitch;

  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(0);
  const [minPitch, setMinPitch] = useState(defaultMin);
  const [maxPitch, setMaxPitch] = useState(defaultMax);
  const container = useRef<HTMLDivElement>(null);

  const pitchRange = useCallback(
    (yaw: number) => {
      const min = applyPitchYawLimits(
        -Math.PI,
        yaw,
        p,
        y,
        hasImprovedVerticalStabilizer,
        hasDownImprovedVerticalStabilizer,
      );
      const max = applyPitchYawLimits(
        Math.PI,
        yaw,
        p,
        y,
        hasImprovedVerticalStabilizer,
        hasDownImprovedVerticalStabilizer,
      );

      return [min, max] as const;
    },
    [p, y, hasImprovedVerticalStabilizer, hasDownImprovedVerticalStabilizer],
  );

  // keep the current aim within the new limits when the gun or turret changes
  useEffect(() => {
    const [min, max] = pitchRange(modelTransformEvent.last!.yaw);
    const nextYaw = min[1];
    const nextPitch = clamp(modelTransformEvent.last!.pitch, min[0], max[0]);

    setPitch(nextPitch);
    setYaw(nextYaw);
    setMinPitch(min[0] - initialTurretPitch);
    setMaxPitch(max[0] - initialTurretPitch);
    modelTransformEvent.dispatch({ pitch: nextPitch, yaw: nextYaw });
  }, [protagonist.tank.id, protagonist.turret.id, protagonist.gun.id, p]);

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
    (event: MouseEvent<HTMLDivElement>) => {
      const rect = container.current!.getBoundingClientRect();
      const size = Math.min(rect.width, rect.height);
      const u = event.clientX - rect.left - rect.width / 2;
      const v = event.clientY - rect.top - rect.height / 2;
      const [min, max] = pitchRange(Math.atan2(u, -v));
      const nextYaw = min[1];
      const distance = clamp(
        2 * Math.sqrt((u / size) ** 2 + (v / size) ** 2),
        0,
        1,
      );
      const nextPitch = clamp(
        degToRad(magInverse(-distance)) + initialTurretPitch,
        min[0],
        max[0],
      );

      setPitch(nextPitch);
      setYaw(nextYaw);
      setMinPitch(min[0] - initialTurretPitch);
      setMaxPitch(max[0] - initialTurretPitch);

      modelTransformEvent.dispatch({ pitch: nextPitch, yaw: nextYaw });
    },
    [pitchRange, initialTurretPitch],
  );

  // touch only aims on tap so flicks over the toy still scroll the page
  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "touch") return;
      aimAt(event);
    },
    [aimAt],
  );

  return (
    <div className={styles.flexibility}>
      <div className={styles.side}>
        {modelRequested && <TankopediaFlexibilityCanvas />}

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

      <div
        ref={container}
        className={styles.radial}
        onPointerMove={handlePointerMove}
        onClick={aimAt}
      >
        <div className={styles.texture} />

        <div className={styles.square}>
          <svg className={styles.limits} viewBox="-1 -1 2 2">
            <path
              fillRule="evenodd"
              fill="var(--gray-5)"
              stroke="var(--gray-8)"
              strokeWidth="1px"
              vectorEffect="non-scaling-stroke"
              d={path}
            />
            <path
              stroke="var(--gray-10)"
              fill="transparent"
              strokeWidth="1px"
              strokeDasharray="0.5rem 0.5rem"
              vectorEffect="non-scaling-stroke"
              d="M 0.5 0 A 0.5 0.5 0 1 1 -0.5 0 A 0.5 0.5 0 1 1 0.5 0 Z"
            />
          </svg>

          <div
            className={styles.dot}
            style={{
              left: `${50 * (dotX + 1)}%`,
              bottom: `${50 * (dotY + 1)}%`,
            }}
          />
        </div>

        <div
          className={styles.pointer}
          style={{ transform: `translateX(-50%) rotate(${yaw + Math.PI}rad)` }}
        />

        <TankopediaToyCornerStat
          label={strings.tanks.toys.flexibility.pitch}
          value={degrees(radToDeg(pitch - initialTurretPitch))}
          position={TankopediaToyCornerStatPosition.TopLeft}
        />
        <TankopediaToyCornerStat
          label={strings.tanks.toys.flexibility.yaw}
          value={degrees(radToDeg(yaw))}
          position={TankopediaToyCornerStatPosition.TopRight}
        />
        <TankopediaToyCornerStat
          label={strings.tanks.toys.flexibility.max}
          value={degrees(radToDeg(maxPitch))}
          position={TankopediaToyCornerStatPosition.BottomLeft}
        />
        <TankopediaToyCornerStat
          label={strings.tanks.toys.flexibility.min}
          value={degrees(radToDeg(minPitch))}
          position={TankopediaToyCornerStatPosition.BottomRight}
        />
      </div>
    </div>
  );
}
