import type { RefObject } from "react";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaDisplay } from "../../stores/tankopediaPersistent/constants";
import { LazyImage } from "../LazyImage";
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
  const requestedDisplay = Tankopedia.use(
    (state) => state.loaders.display.requested,
  );
  const isVisible = Tankopedia.use((state) => state.showControls);

  return (
    <div className={styles.options} data-visible={isVisible}>
      <div className={styles.controls}>
        <ScreenshotButton
          color="gray"
          variant="soft"
          highContrast
          canvas={canvas}
          name={name}
        />
        <TankopediaPoseMenu />
        <TankopediaGraphicsMenu />
        <TankopediaHighlightModeMenu />
      </div>

      <div>
        <SegmentedControl
          onValueChange={(value) => {
            Tankopedia.mutate((draft) => {
              draft.loaders.display.requested = Number(value);
            });
          }}
          value={`${requestedDisplay}`}
          options={[
            {
              label: (
                <LazyImage src="/assets/images/icons/tankopedia-model.png" />
              ),
              value: `${TankopediaDisplay.Model}`,
            },
            {
              label: (
                <LazyImage src="/assets/images/icons/tankopedia-dynamic-armor.png" />
              ),
              value: `${TankopediaDisplay.DynamicArmor}`,
            },
            {
              label: (
                <LazyImage src="/assets/images/icons/tankopedia-static-armor.png" />
              ),
              value: `${TankopediaDisplay.StaticArmor}`,
            },
          ]}
        />
      </div>
    </div>
  );
}
