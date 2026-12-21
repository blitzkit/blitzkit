import { alias } from "@blitzkit/core";
import type { CSSProperties } from "react";
import { MinimapSprite } from "../../config/mapSketch";
import type { MinimapOverlay } from "../../core/maps/minimapOverlay";
import { Maps, MapMode } from "../../stores/maps";
import styles from "./index.module.css";

interface MapSketchOverlayProps {
  overlay: MinimapOverlay;
}

const SPRITES = {
  "--spawn-sprite": `url(${alias("api", `maps/minimap/${MinimapSprite.Spawn}.webp`)})`,
  "--ring-sprite": `url(${alias("api", `maps/minimap/${MinimapSprite.BaseRing}.webp`)})`,
  "--flag-sprite": `url(${alias("api", `maps/minimap/${MinimapSprite.BaseFlag}.webp`)})`,
} as CSSProperties;

export function MapSketchOverlay({ overlay }: MapSketchOverlayProps) {
  const mode = Maps.use((state) => state.mode);

  let bases = overlay.encounterBases;

  if (mode === MapMode.Supremacy) bases = overlay.supremacyBases;

  return (
    <div className={styles.overlay} style={SPRITES}>
      {bases.map(({ letter, position: [x, y] }, index) => (
        <div
          className={styles.base}
          key={`${mode}-${index}`}
          style={{ "--x": x, "--y": y } as CSSProperties}
        >
          <span className={styles.ring} />

          {letter === undefined ? (
            <span className={styles.flag} />
          ) : (
            <span className={styles.letter}>{letter}</span>
          )}
        </div>
      ))}

      {overlay.spawns.map(({ team, pointNumber, position: [x, y] }) => (
        <div
          className={styles.spawn}
          data-team={team}
          key={`${team}-${pointNumber}`}
          style={{ "--x": x, "--y": y } as CSSProperties}
        >
          <span className={styles.icon} />

          {pointNumber !== undefined && (
            <span className={styles.number}>{pointNumber}</span>
          )}
        </div>
      ))}
    </div>
  );
}
