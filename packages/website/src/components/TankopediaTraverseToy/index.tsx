import { literals } from "@blitzkit/i18n";
import { useCallback, useRef, useState } from "react";
import { radToDeg } from "three/src/math/MathUtils.js";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import type { ComputedCharacteristics } from "../../types/characteristics";
import { Checkbox } from "../Checkbox";
import { SegmentedControl } from "../SegmentedControl";
import {
  TankopediaToyCornerStat,
  TankopediaToyCornerStatPosition,
} from "../TankopediaToyCornerStat";
import { TankopediaToyTexture } from "../TankopediaToyTexture";
import { TankopediaTraverseCanvas } from "../TankopediaTraverseCanvas";
import styles from "./index.module.css";

const terrains = ["hard", "medium", "soft"] as const;
type Terrain = (typeof terrains)[number];

interface TankopediaTraverseToyProps {
  characteristics: ComputedCharacteristics;
}

export function TankopediaTraverseToy({
  characteristics,
}: TankopediaTraverseToyProps) {
  const modelRequested = Tankopedia.use(
    (state) => state.loaders.model.requested,
  );

  const arc = useRef<HTMLDivElement>(null!);
  const counter = useRef<HTMLElement>(null!);

  const [terrain, setTerrain] = useState<Terrain>("hard");
  const [rotateHull, setRotateHull] = useState(true);
  const [rotateTurret, setRotateTurret] = useState(true);

  const strings = useStrings();

  const hullSpeed = characteristics.get(
    `hull_traverse_speed_${terrain}`,
  ) as number;
  const turretTraverseSpeed = characteristics.get(
    "turret_traverse_speed",
  ) as number;

  const isTurretless =
    characteristics.has("azimuth_left") || characteristics.has("azimuth_right");

  // Without a turret there are no toggles, and only the hull turns
  const turretSpeed = !isTurretless && rotateTurret ? turretTraverseSpeed : 0;
  const hullSpeedEffective = isTurretless || rotateHull ? hullSpeed : 0;

  const effectiveSpeed = turretSpeed + hullSpeedEffective;

  // Written straight to the DOM, since it runs every frame
  const handleTurn = useCallback(
    (yaw: number) => {
      const lapYaw = yaw % (2 * Math.PI);
      const progress = `${(100 * lapYaw) / (2 * Math.PI)}%`;

      // The first lap draws the arc and the second wipes it from its start
      const isWiping = yaw >= 2 * Math.PI;
      const { style } = arc.current;

      style.setProperty("--start", isWiping ? progress : "0%");
      style.setProperty("--end", isWiping ? "100%" : progress);

      if (effectiveSpeed === 0) {
        counter.current.textContent = "-";
        return;
      }

      const elapsed = (radToDeg(lapYaw) / effectiveSpeed).toFixed(1);
      const total = (360 / effectiveSpeed).toFixed(1);

      counter.current.textContent = literals(strings.units.s, {
        value: literals(strings.units.fraction, {
          numerator: elapsed,
          denominator: total,
        }),
      });
    },
    [effectiveSpeed, strings],
  );

  const terrainOptions = terrains.map((terrain) => ({
    value: terrain,
    label:
      strings.tanks.characteristics.items[`hull_traverse_speed_${terrain}`],
  }));

  return (
    <div className={styles.traverse}>
      <TankopediaToyTexture />

      {modelRequested && (
        <TankopediaTraverseCanvas
          isTurretless={isTurretless}
          hullSpeed={hullSpeedEffective}
          turretSpeed={turretSpeed}
          onTurn={handleTurn}
        />
      )}

      <div ref={arc} className={styles.arc}>
        <div className={styles.ring} />
        <div className={styles.core} />
      </div>

      <TankopediaToyCornerStat
        label={strings.tanks.toys.traverse.speed}
        value={literals(strings.units.deg_s, {
          value: effectiveSpeed.toFixed(0),
        })}
        position={TankopediaToyCornerStatPosition.TopLeft}
      />
      <TankopediaToyCornerStat
        label={strings.tanks.toys.traverse.time}
        value="-"
        valueRef={counter}
        position={TankopediaToyCornerStatPosition.TopRight}
      />

      <div className={styles.controls}>
        {!isTurretless && (
          <div className={styles.toggles}>
            <Checkbox checked={rotateHull} onCheckedChange={setRotateHull}>
              {strings.tanks.toys.traverse.hull}
            </Checkbox>
            <Checkbox checked={rotateTurret} onCheckedChange={setRotateTurret}>
              {strings.tanks.toys.traverse.turret}
            </Checkbox>
          </div>
        )}

        <SegmentedControl
          options={terrainOptions}
          value={terrain}
          onValueChange={(value) => {
            const nextTerrain = terrains.find((terrain) => terrain === value);
            if (nextTerrain) setTerrain(nextTerrain);
          }}
          variant="underline"
        />
      </div>
    </div>
  );
}
