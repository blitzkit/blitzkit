import { literals } from "@blitzkit/i18n";
import { times } from "lodash-es";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { clamp, degToRad, radToDeg } from "three/src/math/MathUtils.js";
import { FLEXIBILITY_OUTLINE_RESOLUTION } from "../../config/flexibilityToy";
import { applyPitchYawLimits } from "../../core/blitz/applyPitchYawLimits";
import { extendPitchLimits } from "../../core/blitz/extendPitchLimits";
import { targetModelTransformEvent } from "../../core/blitzkit/modelTransform";
import { useCharacteristics } from "../../hooks/useCharacteristics";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { limitGunAim } from "../../tankopedia/limitGunAim";
import { DuelSide } from "../../types/duelSide";
import { TankopediaFlexibilityCanvas } from "../TankopediaFlexibilityCanvas";
import {
  TankopediaToyCornerStat,
  TankopediaToyCornerStatPosition,
} from "../TankopediaToyCornerStat";
import { TankopediaToyTexture } from "../TankopediaToyTexture";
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

export function TankopediaFlexibilityToy() {
  const strings = useStrings();
  const degrees = (value: number) =>
    literals(strings.common.units.deg, { value: value.toFixed(0) });
  const protagonist = useDuelModules(DuelSide.Protagonist);
  const modelRequested = Tankopedia.use(
    (state) => state.loaders.model.requested,
  );

  const models = useDuelModels(DuelSide.Protagonist);
  const characteristics = useCharacteristics(DuelSide.Protagonist);

  const depressionBonus = characteristics.get(
    "_pitch_limit_down_bonus",
  ) as number;
  const elevationBonus = characteristics.get("_pitch_limit_up_bonus") as number;

  const p = extendPitchLimits(
    models.gun.pitch!,
    depressionBonus,
    elevationBonus,
  );
  const f = p.front;

  // the turret's baked-in mount tilt is folded into displayed pitch values
  const initialTurretPitch = degToRad(
    models.tank.initial_turret_rotation?.pitch ?? 0,
  );

  const defaultMin = -degToRad(f?.max ?? p.max) - initialTurretPitch;
  const defaultMax = -degToRad(f?.min ?? p.min) - initialTurretPitch;

  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(0);
  const [minPitch, setMinPitch] = useState(defaultMin);
  const [maxPitch, setMaxPitch] = useState(defaultMax);
  const container = useRef<HTMLDivElement>(null);

  const pitchRange = useCallback((yaw: number) => {
    const min = limitGunAim(-Math.PI, yaw);
    const max = limitGunAim(Math.PI, yaw);

    return [min, max] as const;
  }, []);

  // keep the current aim within the new limits when the loadout changes
  useEffect(() => {
    const [min, max] = pitchRange(targetModelTransformEvent.last!.yaw);
    const nextYaw = min[1];
    const nextPitch = clamp(
      targetModelTransformEvent.last!.pitch,
      min[0],
      max[0],
    );

    setPitch(nextPitch);
    setYaw(nextYaw);
    setMinPitch(min[0] - initialTurretPitch);
    setMaxPitch(max[0] - initialTurretPitch);
    targetModelTransformEvent.dispatch({ pitch: nextPitch, yaw: nextYaw });
  }, [
    protagonist.tank.id,
    protagonist.turret.id,
    protagonist.gun.id,
    depressionBonus,
    elevationBonus,
  ]);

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
    (event: MouseEvent<HTMLDivElement>) => {
      const rect = container.current!.getBoundingClientRect();
      const size = Math.min(rect.width, rect.height);
      const u = event.clientX - rect.left - rect.width / 2;
      const v = event.clientY - rect.top - rect.height / 2;
      const [min, max] = pitchRange(Math.atan2(-u, -v));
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

      targetModelTransformEvent.dispatch({ pitch: nextPitch, yaw: nextYaw });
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
        <TankopediaToyTexture />

        <div className={styles.square}>
          <svg className={styles.limits} viewBox="-1 -1 2 2">
            <path
              fillRule="evenodd"
              fill="var(--gray-5)"
              stroke="var(--gray-8)"
              strokeWidth="1px"
              vectorEffect="non-scaling-stroke"
              d={outline}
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
              left: `${50 * (dot.x + 1)}%`,
              bottom: `${50 * (dot.y + 1)}%`,
            }}
          />
        </div>

        <div
          className={styles.pointer}
          style={{ transform: `translateX(-50%) rotate(${Math.PI - yaw}rad)` }}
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
