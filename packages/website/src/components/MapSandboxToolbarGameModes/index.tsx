import type { MapGameMode } from "@blitzkit/core";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Maps } from "../../stores/maps";
import { MapSandboxBaseIcon } from "../MapSandboxBaseIcon";
import { MapSandboxToolbarButton } from "../MapSandboxToolbarButton";
import styles from "./index.module.css";

const maps = await api.maps();

// Picks the game mode whose bases are shown
export function MapSandboxToolbarGameModes() {
  const unwrap = useUnwrapper();

  const id = Maps.use((state) => state.id);
  const selected = Maps.use((state) => state.mode);

  const handleSelect = useCallback((mode: MapGameMode) => {
    Maps.mutate((draft) => {
      draft.mode = mode;
    });
  }, []);

  if (maps.maps[id].modes.length < 2) return null;

  return (
    <div className={styles["game-modes"]}>
      {maps.maps[id].modes.map((mode) => (
        <MapSandboxToolbarButton
          key={mode}
          tooltip={unwrap(maps.modes[mode].name!)}
          tooltipSide="top"
          orientation="horizontal"
          size="regular"
          selected={mode === selected}
          onClick={() => handleSelect(mode)}
        >
          <MapSandboxBaseIcon className={styles.icon} mode={mode} index={0} />
        </MapSandboxToolbarButton>
      ))}
    </div>
  );
}
