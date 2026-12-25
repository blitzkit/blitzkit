import { alias, isExplosive } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n";
import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { clamp, degToRad, radToDeg } from "three/src/math/MathUtils.js";
import type { ToyProps } from "../../config/toys";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useStrings } from "../../hooks/useStrings";
import { DuelSide } from "../../types/duelSide";
import { LazyImage } from "../LazyImage";
import {
  TankopediaToyCornerStat,
  TankopediaToyCornerStatPosition,
} from "../TankopediaToyCornerStat";
import styles from "./index.module.css";

export function TankopediaRicochetToy({ characteristics }: ToyProps) {
  const strings = useStrings();
  const protagonist = useDuelModules(DuelSide.Protagonist);
  const container = useRef<HTMLDivElement>(null);
  const normalizationValue = characteristics.get("normalization");
  const ricochetValue = characteristics.get("ricochet");
  const normalization = degToRad(
    typeof normalizationValue === "number" ? normalizationValue : 0,
  );
  const ricochet = degToRad(
    typeof ricochetValue === "number" ? ricochetValue : 90,
  );
  const explodes = isExplosive(protagonist.shell.type);
  const [rawAngle, setAngle] = useState(degToRad(-25));
  const angle = explodes ? degToRad(-70) : rawAngle;
  const doesRicochet = Math.abs(angle) >= ricochet;
  const effectiveAngle = doesRicochet
    ? -angle + Math.PI
    : Math.sign(angle) * Math.max(0, Math.abs(angle) - normalization);
  const armorPercentage = Math.min(999, 100 / Math.cos(effectiveAngle));

  const aimAt = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (explodes) return;

      const rect = container.current!.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 3;
      const y = event.clientY - rect.top - rect.height / 2;

      setAngle(clamp(Math.atan2(-y, x), -Math.PI / 2, Math.PI / 2));
    },
    [explodes],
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
    <div
      ref={container}
      className={styles.visualizer}
      onPointerMove={handlePointerMove}
      onClick={aimAt}
    >
      <div className={styles.armor}>
        <div className={styles.texture} />
      </div>

      <div
        className={styles.zones}
        style={
          {
            "--normalization-angle": `${normalization}rad`,
            "--ricochet-angle": `${ricochet}rad`,
          } as CSSProperties
        }
      />

      <div
        className={styles["shell-path"]}
        style={
          {
            "--rotation-angle": `${-Math.PI / 2 - angle}rad`,
          } as CSSProperties
        }
      >
        <div className={styles.extension} />
        <div className={styles.line} />
        <LazyImage
          className={styles.shell}
          src={alias("api", `icons/shells/${protagonist.shell.icon}.webp`)}
        />
      </div>

      <div
        className={styles["effective-path"]}
        style={
          {
            "--rotation-angle": `${-Math.PI / 2 - effectiveAngle}rad`,
          } as CSSProperties
        }
      >
        <div className={styles.line} />
      </div>

      <TankopediaToyCornerStat
        label={strings.tanks.toys.ricochet.angle}
        value={literals(strings.common.units.deg, {
          value: radToDeg(Math.abs(angle)).toFixed(0),
        })}
        position={TankopediaToyCornerStatPosition.TopLeft}
      />
      <TankopediaToyCornerStat
        label={strings.tanks.toys.ricochet.normalization}
        value={
          doesRicochet
            ? "-"
            : literals(strings.common.units.deg, {
                value: radToDeg(
                  Math.min(normalization, Math.abs(angle)),
                ).toFixed(0),
              })
        }
        position={TankopediaToyCornerStatPosition.TopRight}
      />
      <TankopediaToyCornerStat
        label={strings.tanks.toys.ricochet.effective}
        value={
          doesRicochet
            ? "-"
            : literals(strings.common.units.deg, {
                value: radToDeg(Math.abs(effectiveAngle)).toFixed(0),
              })
        }
        position={TankopediaToyCornerStatPosition.BottomLeft}
      />
      <TankopediaToyCornerStat
        label={strings.tanks.toys.ricochet.armor}
        value={
          doesRicochet
            ? "-"
            : literals(strings.common.units.percentage, {
                value: armorPercentage.toFixed(0),
              })
        }
        position={TankopediaToyCornerStatPosition.BottomRight}
      />

      {explodes && (
        <div className={styles["explosive-overlay"]}>
          {strings.tanks.toys.ricochet.no_ricochet}
        </div>
      )}
    </div>
  );
}
