import { useCallback } from "react";
import { useStrings } from "../../hooks/useStrings";
import { Maps, MapMode } from "../../stores/maps";
import { MapSketchActions } from "../MapSketchActions";
import { SegmentedControl } from "../SegmentedControl";
import styles from "./index.module.css";

interface MapSketchHeaderProps {
  supremacy: boolean;
}

export function MapSketchHeader({ supremacy }: MapSketchHeaderProps) {
  const strings = useStrings();

  const mode = Maps.use((state) => state.mode);

  const encounter = {
    value: `${MapMode.Encounter}`,
    label: strings.maps.sketch.modes.encounter,
  };
  const supremacyOption = {
    value: `${MapMode.Supremacy}`,
    label: strings.maps.sketch.modes.supremacy,
  };
  const options = supremacy ? [encounter, supremacyOption] : [encounter];

  const handleModeChange = useCallback((value: string) => {
    Maps.mutate((state) => {
      state.mode = Number(value);
    });
  }, []);

  return (
    <div className={styles.header}>
      <SegmentedControl
        value={`${mode}`}
        onValueChange={handleModeChange}
        options={options}
      />

      <MapSketchActions />
    </div>
  );
}
