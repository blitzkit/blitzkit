import { literals } from "@blitzkit/i18n";
import { EyeOpenIcon } from "@radix-ui/react-icons";
import {
  useCallback,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { ToyProps } from "../../config/toys";
import { useStrings } from "../../hooks/useStrings";
import { Code } from "../Code";
import { SegmentedControl } from "../SegmentedControl";
import { Slider } from "../Slider";
import styles from "./index.module.css";

const viewRangeMaps = [
  { id: "ghost-factory", string: "ghost_factory", size: 512 },
  { id: "dead-rail", string: "dead_rail", size: 512 },
] as const;

export function TankopediaViewRangeToy({ characteristics }: ToyProps) {
  const strings = useStrings();
  const [mapId, setMapId] = useState<string>(viewRangeMaps[0].id);
  const [camouflage, setCamouflage] = useState(0);
  const container = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLDivElement>(null);
  const map = viewRangeMaps.find(({ id }) => id === mapId) ?? viewRangeMaps[0];
  const viewRange = characteristics.get("view_range") as number;
  const resolvedViewRange = viewRange * (1 - camouflage);

  const moveTo = useCallback((event: MouseEvent<HTMLDivElement>) => {
    const rect = container.current!.getBoundingClientRect();
    range.current!.style.left = `${event.clientX - rect.left}px`;
    range.current!.style.top = `${event.clientY - rect.top - 16}px`;
  }, []);

  // touch only moves on tap so flicks over the toy still scroll the page
  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "touch") return;
      moveTo(event);
    },
    [moveTo],
  );

  return (
    <div
      ref={container}
      className={styles["view-range"]}
      onPointerMove={handlePointerMove}
      onClick={moveTo}
    >
      <div
        className={styles.map}
        style={{
          backgroundImage: `url(/assets/images/tankopedia/visualizers/range/${map.id}.png)`,
        }}
      />

      <div
        ref={range}
        className={styles.range}
        style={{ width: `${((2 * resolvedViewRange) / map.size) * 100}%` }}
      >
        <EyeOpenIcon width="1.25rem" height="1.25rem" />
        {literals(strings.common.units.m, {
          value: resolvedViewRange.toFixed(0),
        })}
      </div>

      <div className={styles.camouflage}>
        <span>{strings.tanks.toys.view_range.camo}</span>

        <Slider.Root
          className={styles.slider}
          value={[camouflage]}
          min={0}
          max={0.5}
          step={Number.EPSILON}
          onValueChange={([value]) => setCamouflage(value)}
        >
          <Slider.Track>
            <Slider.Range />
          </Slider.Track>
          <Slider.Thumb />
        </Slider.Root>

        <Code size="minor">
          {literals(strings.common.units.percentage, {
            value: Math.round(camouflage * 100),
          })}
        </Code>
      </div>

      <div className={styles.maps}>
        <SegmentedControl
          options={viewRangeMaps.map(({ id, string }) => ({
            value: id,
            label: strings.tanks.toys.view_range[string],
          }))}
          value={mapId}
          onValueChange={setMapId}
          variant="underline"
        />
      </div>
    </div>
  );
}
