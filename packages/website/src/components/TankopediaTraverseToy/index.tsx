import { literals } from "@blitzkit/i18n";
import { useEffect, useRef, useState } from "react";
import { useStrings } from "../../hooks/useStrings";
import type { ComputedCharacteristics } from "../../types/characteristics";
import { Checkbox } from "../Checkbox";
import { Code } from "../Code";
import { LazyImage } from "../LazyImage";
import { SegmentedControl } from "../SegmentedControl";
import styles from "./index.module.css";

const terrains = ["hard", "medium", "soft"] as const;
type Terrain = (typeof terrains)[number];

interface TankopediaTraverseToyProps {
  characteristics: ComputedCharacteristics;
}

export function TankopediaTraverseToy({
  characteristics,
}: TankopediaTraverseToyProps) {
  const hull = useRef<HTMLDivElement>(null);
  const turret = useRef<HTMLImageElement>(null);

  const [terrain, setTerrain] = useState<Terrain>("hard");
  const [rotateHull, setRotateHull] = useState(true);
  const [rotateTurret, setRotateTurret] = useState(true);

  const turretAngle = useRef(0);
  const hullAngle = useRef(0);

  const strings = useStrings();

  const hullSpeed = characteristics.get(
    `hull_traverse_speed_${terrain}`,
  ) as number;
  const turretTraverseSpeed = characteristics.get(
    "turret_traverse_speed",
  ) as number;

  const isTurretless =
    characteristics.has("azimuth_left") || characteristics.has("azimuth_right");

  // Turretless tanks still have a traverse speed, but it only aims the gun within its arc
  const turretSpeed = rotateTurret && !isTurretless ? turretTraverseSpeed : 0;
  const hullSpeedEffective = rotateHull ? hullSpeed : 0;

  useEffect(() => {
    let cancel = false;
    const turretSpeedRad = (turretSpeed * Math.PI) / 180;
    const hullSpeedRad = (hullSpeedEffective * Math.PI) / 180;
    let lastT = Date.now() / 1000;

    function frame() {
      const t = Date.now() / 1000;
      const dt = t - lastT;
      lastT = t;

      if (turret.current) {
        turretAngle.current =
          (turretAngle.current + turretSpeedRad * dt) % (2 * Math.PI);
        turret.current.style.transform = `translate(-50%, -50%) rotate(${-turretAngle.current}rad)`;
      }

      if (hull.current) {
        hullAngle.current =
          (hullAngle.current + hullSpeedRad * dt) % (2 * Math.PI);
        hull.current.style.transform = `translate(-50%, -50%) rotate(${-hullAngle.current}rad)`;
      }

      if (!cancel) requestAnimationFrame(frame);
    }

    frame();

    return () => {
      cancel = true;
    };
  }, [hullSpeedEffective, turretSpeed]);

  const terrainOptions = terrains.map((terrain) => ({
    value: terrain,
    label:
      strings.tanks.characteristics.items[`hull_traverse_speed_${terrain}`],
  }));

  return (
    <div className={styles.traverse}>
      <div ref={hull} className={styles.hull} data-turretless={isTurretless}>
        <LazyImage
          draggable="false"
          className={styles.image}
          src={`/media/toys/hull${isTurretless ? "-only" : ""}.png`}
        />

        {!isTurretless && (
          <LazyImage
            draggable="false"
            ref={turret}
            className={styles.turret}
            src="/media/toys/turret.png"
          />
        )}
      </div>

      <div className={styles.toggles}>
        {!isTurretless && (
          <>
            <Checkbox checked={rotateHull} onCheckedChange={setRotateHull}>
              {strings.tanks.toys.traverse.hull}
            </Checkbox>
            <Checkbox checked={rotateTurret} onCheckedChange={setRotateTurret}>
              {strings.tanks.toys.traverse.turret}
            </Checkbox>
          </>
        )}
      </div>

      <div className={styles.terrain}>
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

      <div className={styles.effective}>
        <span>{strings.tanks.toys.traverse.effective}</span>
        <Code size="minor">
          {literals(strings.units.deg_s, {
            value: (turretSpeed + hullSpeedEffective).toFixed(1),
          })}
        </Code>
      </div>
    </div>
  );
}
