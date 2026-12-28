import type { RefObject } from "react";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { LazyImage } from "../LazyImage";
import { SandboxEdge, SandboxEdgeSide } from "../SandboxEdge";
import { ScreenshotButton } from "../ScreenshotButton";
import { SegmentedControl } from "../SegmentedControl";
import { TankopediaGraphicsMenu } from "../TankopediaGraphicsMenu";
import { TankopediaHighlightModeMenu } from "../TankopediaHighlightModeMenu";
import { TankopediaPoseMenu } from "../TankopediaPoseMenu";
import styles from "./index.module.css";

interface TankopediaOptionsProps {
  canvas: RefObject<HTMLCanvasElement>;
  name: string;
}

export function TankopediaOptions({ canvas, name }: TankopediaOptionsProps) {
  const requestedTab = Tankopedia.use((state) => state.loaders.tab.requested);
  const isVisible = Tankopedia.use((state) => state.showControls);

  return (
    <SandboxEdge
      className={styles.options}
      side={SandboxEdgeSide.Bottom}
      visible={isVisible}
    >
      <div className={styles.controls}>
        <TankopediaPoseMenu />
        <ScreenshotButton
          color="gray"
          variant="soft"
          highContrast
          canvas={canvas}
          name={name}
        />
        <TankopediaGraphicsMenu />
        <TankopediaHighlightModeMenu />
      </div>

      <div className={styles.display}>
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
    </SandboxEdge>
  );
}
