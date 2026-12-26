import { useCallback } from "react";
import { Maps, MapView } from "../../stores/maps";
import { MapSandboxViewMenu } from "../MapSandboxViewMenu";
import { MapViewIconMinimap } from "../MapViewIconMinimap";
import { MapViewIconModel } from "../MapViewIconModel";
import { SegmentedControl } from "../SegmentedControl";
import styles from "./index.module.css";

export function MapSandboxOptions() {
  const revealed = Maps.use((state) => state.revealed);
  const view = Maps.use((state) => state.view);

  const handleViewChange = useCallback((value: string) => {
    Maps.mutate((state) => {
      state.view = Number(value);
      state.disturbed = true;
    });
  }, []);

  return (
    <div className={styles.options} data-visible={revealed}>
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

      {view === MapView.Map && <MapSandboxViewMenu />}
    </div>
  );
}
