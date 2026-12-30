import { useCallback } from "react";
import { Maps, MapView } from "../../stores/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";
import type { Graphics } from "../../types/graphics";
import { GraphicsMenu } from "../GraphicsMenu";
import { MapSandboxToolbarGameModes } from "../MapSandboxToolbarGameModes";
import { MapSandboxViewMenu } from "../MapSandboxViewMenu";
import { MapViewIconMinimap } from "../MapViewIconMinimap";
import { MapViewIconModel } from "../MapViewIconModel";
import { SandboxEdge, SandboxEdgeSide } from "../SandboxEdge";
import { SegmentedControl } from "../SegmentedControl";
import styles from "./index.module.css";

export function MapSandboxOptions() {
  const revealed = Maps.use((state) => state.revealed);
  const view = Maps.use((state) => state.view);
  const graphics = MapsPersistent.use((state) => state.graphics);

  const handleViewChange = useCallback((value: string) => {
    Maps.mutate((state) => {
      state.view = Number(value);
    });
  }, []);

  const handleGraphicsChange = useCallback((value: Graphics) => {
    MapsPersistent.mutate((draft) => {
      draft.graphics = value;
    });
  }, []);

  return (
    <SandboxEdge
      side={SandboxEdgeSide.Bottom}
      visible={revealed}
      className={styles.edge}
    >
      <div className={styles.options}>
        {view === MapView.Map && (
          <>
            <MapSandboxViewMenu />
            <GraphicsMenu
              value={graphics}
              onValueChange={handleGraphicsChange}
            />
          </>
        )}

        <MapSandboxToolbarGameModes />
      </div>

      <div className={styles.view}>
        <SegmentedControl
          value={`${view}`}
          onValueChange={handleViewChange}
          options={[
            {
              value: `${MapView.Map}`,
              label: <MapViewIconModel className={styles["view-icon"]} />,
            },
            {
              value: `${MapView.Minimap}`,
              label: <MapViewIconMinimap className={styles["view-icon"]} />,
            },
          ]}
        />
      </div>
    </SandboxEdge>
  );
}
