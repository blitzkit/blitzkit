import { alias } from "@blitzkit/core";
import {
  ArrowTopRightIcon,
  EraserIcon,
  Pencil1Icon,
  SlashIcon,
} from "@radix-ui/react-icons";
import type { CSSProperties } from "react";
import { useCallback } from "react";
import {
  MAP_SKETCH_DRAWING_TOOLS,
  MAP_SKETCH_MARKERS,
  MAP_SKETCH_SIZE_PREVIEW_SCALE,
  MAP_SKETCH_SIZES,
  MapSketchMarker,
  MapSketchTeam,
  MapSketchTool,
} from "../../config/mapSketch";
import { useStrings } from "../../hooks/useStrings";
import { MapSketch } from "../../stores/mapSketch";
import { Card } from "../Card";
import { IconButton } from "../IconButton";
import { Text } from "../Text";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const TOOL_ICONS = new Map<MapSketchTool, typeof Pencil1Icon>([
  [MapSketchTool.Pen, Pencil1Icon],
  [MapSketchTool.Line, SlashIcon],
  [MapSketchTool.Arrow, ArrowTopRightIcon],
  [MapSketchTool.Eraser, EraserIcon],
]);

interface MapSketchTeamPanelProps {
  team: MapSketchTeam;
}

export function MapSketchTeamPanel({ team }: MapSketchTeamPanelProps) {
  const strings = useStrings();

  const active = MapSketch.use((state) => state.team === team);
  const tool = MapSketch.use((state) => state.tool);
  const marker = MapSketch.use((state) => state.marker);
  const size = MapSketch.use((state) => state.size);

  const selectMarker = useCallback(
    (selected: MapSketchMarker) => {
      MapSketch.mutate((state) => {
        state.team = team;
        state.tool = MapSketchTool.Marker;
        state.marker = selected;
      });
    },
    [team],
  );

  const selectTool = useCallback(
    (selected: MapSketchTool) => {
      MapSketch.mutate((state) => {
        state.team = team;
        state.tool = selected;
      });
    },
    [team],
  );

  const selectSize = useCallback(
    (selected: number) => {
      MapSketch.mutate((state) => {
        state.team = team;
        state.size = selected;
      });
    },
    [team],
  );

  return (
    <Card className={styles.panel} data-team={team}>
      <Text className={styles.title} weight="bold">
        {strings.maps.sketch.teams[team]}
      </Text>

      <div className={styles.markers}>
        {MAP_SKETCH_MARKERS.map((option) => (
          <Tooltip tooltip={strings.maps.sketch.markers[option]} key={option}>
            <IconButton
              className={styles.tool}
              color={
                active && tool === MapSketchTool.Marker && marker === option
                  ? team
                  : "gray"
              }
              variant="soft"
              radius="2"
              onClick={() => selectMarker(option)}
            >
              <span
                className={styles.marker}
                style={
                  {
                    "--sprite": `url(${alias("api", `maps/markers/${option}.webp`)})`,
                  } as CSSProperties
                }
              />
            </IconButton>
          </Tooltip>
        ))}
      </div>

      <div className={styles.tools}>
        {MAP_SKETCH_DRAWING_TOOLS.map((option) => {
          const Icon = TOOL_ICONS.get(option)!;

          return (
            <Tooltip tooltip={strings.maps.sketch.tools[option]} key={option}>
              <IconButton
                className={styles.tool}
                color={active && tool === option ? team : "gray"}
                variant="soft"
                radius="2"
                onClick={() => selectTool(option)}
              >
                <Icon className={styles.icon} />
              </IconButton>
            </Tooltip>
          );
        })}
      </div>

      <div className={styles.sizes}>
        {MAP_SKETCH_SIZES.map((option, index) => (
          <IconButton
            className={styles.tool}
            color={active && size === index ? team : "gray"}
            variant="soft"
            radius="2"
            key={option}
            onClick={() => selectSize(index)}
          >
            <span
              className={styles.dot}
              style={
                {
                  "--dot": `${option * MAP_SKETCH_SIZE_PREVIEW_SCALE}px`,
                } as CSSProperties
              }
            />
          </IconButton>
        ))}
      </div>
    </Card>
  );
}
