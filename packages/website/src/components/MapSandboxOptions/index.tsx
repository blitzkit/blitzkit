import { EyeOpenIcon } from "@radix-ui/react-icons";
import { useCallback, type RefObject } from "react";
import { resetViewEvent } from "../../core/maps/resetView";
import { useStrings } from "../../hooks/useStrings";
import { Maps, MapView } from "../../stores/maps";
import { IconButton } from "../IconButton";
import { MapViewIconMinimap } from "../MapViewIconMinimap";
import { MapViewIconModel } from "../MapViewIconModel";
import { SegmentedControl } from "../SegmentedControl";
import { TankopediaFullscreen } from "../TankopediaFullscreen";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

interface MapSandboxOptionsProps {
  target: RefObject<HTMLElement | null>;
}

export function MapSandboxOptions({ target }: MapSandboxOptionsProps) {
  const strings = useStrings();

  const revealed = Maps.use((state) => state.revealed);
  const disturbed = Maps.use((state) => state.disturbed);
  const view = Maps.use((state) => state.view);

  const resetView = useCallback(() => resetViewEvent.emit(), []);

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

      {disturbed && view === MapView.Map && (
        <Tooltip side="top" tooltip={strings.maps.reset_view}>
          <IconButton
            color="gray"
            variant="soft"
            highContrast
            onClick={resetView}
          >
            <EyeOpenIcon />
          </IconButton>
        </Tooltip>
      )}

      {disturbed && <TankopediaFullscreen target={target} />}
    </div>
  );
}
