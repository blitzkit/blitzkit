import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { LazyImage } from "../LazyImage";
import { SegmentedControl } from "../SegmentedControl";
import styles from "./index.module.css";

export function TankopediaOptions() {
  const requestedTab = Tankopedia.use((state) => state.loaders.tab.requested);
  const isVisible = Tankopedia.use((state) => state.showControls);

  return (
    <div className={styles.options} data-visible={isVisible}>
      <div>
        <SegmentedControl
          onValueChange={(value) => {
            Tankopedia.mutate((draft) => {
              draft.loaders.tab.requested = value as TankopediaSandboxTab;
            });
          }}
          value={requestedTab}
          options={Object.values(TankopediaSandboxTab).map((tab) => ({
            label: <LazyImage src={`/assets/images/icons/${tab}.png`} />,
            value: tab,
          }))}
        />
      </div>
    </div>
  );
}
