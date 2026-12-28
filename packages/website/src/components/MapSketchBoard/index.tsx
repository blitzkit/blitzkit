import { alias } from "@blitzkit/core";
import {
  useCallback,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";
import type { Vector2Tuple } from "three";
import {
  MAP_SKETCH_ERASER_RADIUS,
  MAP_SKETCH_HISTORY_LIMIT,
  MAP_SKETCH_MIN_POINT_DISTANCE,
  MAP_SKETCH_SIZES,
  MapSketchTool,
} from "../../config/mapSketch";
import type { MinimapOverlay } from "../../core/maps/minimapOverlay";
import { sketchElementDistance } from "../../core/maps/sketch";
import { MapSketch, type MapSketchElement } from "../../stores/mapSketch";
import { MapSketchMarkerMasks } from "../MapSketchMarkerMasks";
import { MapSketchOverlay } from "../MapSketchOverlay";
import { MapSketchShape } from "../MapSketchShape";
import styles from "./index.module.css";

interface MapSketchBoardProps {
  id: number;
  overlay: MinimapOverlay | null;
  board: RefObject<HTMLDivElement | null>;
}

export function MapSketchBoard({ id, overlay, board }: MapSketchBoardProps) {
  const elements = MapSketch.use((state) => state.elements);
  const tool = MapSketch.use((state) => state.tool);

  const [draft, setDraft] = useState<MapSketchElement | null>(null);

  const svg = useRef<SVGSVGElement>(null);
  const erasing = useRef(false);
  // Pointer events can outrun renders, so the stroke in progress lives here
  const stroke = useRef<MapSketchElement | null>(null);

  const updateDraft = useCallback((element: MapSketchElement | null) => {
    stroke.current = element;
    setDraft(element);
  }, []);

  const toPoint = useCallback((event: PointerEvent<SVGSVGElement>) => {
    const rectangle = svg.current!.getBoundingClientRect();

    return [
      (event.clientX - rectangle.left) / rectangle.width,
      (event.clientY - rectangle.top) / rectangle.height,
    ] satisfies Vector2Tuple;
  }, []);

  const commit = useCallback((element: MapSketchElement) => {
    MapSketch.mutate((state) => {
      state.elements.push(element);
      state.elements = state.elements.slice(-MAP_SKETCH_HISTORY_LIMIT);
      state.undone = [];
      state.nextId++;
    });
  }, []);

  const erase = useCallback((point: Vector2Tuple) => {
    const kept = MapSketch.state.elements.filter(
      (element) =>
        sketchElementDistance(element, point) > MAP_SKETCH_ERASER_RADIUS,
    );

    if (kept.length === MapSketch.state.elements.length) return;

    MapSketch.mutate((state) => {
      state.elements = kept;
    });
  }, []);

  const handlePointerDown = useCallback(
    (event: PointerEvent<SVGSVGElement>) => {
      if (event.button !== 0) {
        return;
      }

      event.currentTarget.setPointerCapture(event.pointerId);

      const point = toPoint(event);
      const { tool, team, size, marker, nextId } = MapSketch.state;
      const element = {
        id: nextId,
        tool,
        team,
        size: MAP_SKETCH_SIZES[size],
        points: [point],
        marker,
      } satisfies MapSketchElement;

      switch (tool) {
        case MapSketchTool.Eraser: {
          erasing.current = true;
          erase(point);

          break;
        }

        case MapSketchTool.Marker: {
          commit(element);

          break;
        }

        case MapSketchTool.Pen: {
          updateDraft(element);

          break;
        }

        case MapSketchTool.Line:
        case MapSketchTool.Arrow: {
          updateDraft({ ...element, points: [point, point] });

          break;
        }
      }
    },
    [toPoint, erase, commit, updateDraft],
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<SVGSVGElement>) => {
      const point = toPoint(event);

      if (erasing.current) {
        erase(point);

        return;
      }

      const current = stroke.current;

      if (current === null) return;

      switch (current.tool) {
        case MapSketchTool.Pen: {
          const last = current.points[current.points.length - 1];

          if (
            Math.hypot(point[0] - last[0], point[1] - last[1]) <
            MAP_SKETCH_MIN_POINT_DISTANCE
          ) {
            return;
          }

          updateDraft({ ...current, points: [...current.points, point] });

          return;
        }

        case MapSketchTool.Line:
        case MapSketchTool.Arrow: {
          updateDraft({ ...current, points: [current.points[0], point] });

          return;
        }

        case MapSketchTool.Marker:
        case MapSketchTool.Eraser: {
          throw new Error(`${current.tool} has no stroke`);
        }
      }
    },
    [toPoint, erase, updateDraft],
  );

  const handlePointerUp = useCallback(() => {
    erasing.current = false;

    if (stroke.current !== null) {
      commit(stroke.current);
      updateDraft(null);
    }
  }, [commit, updateDraft]);

  return (
    <div className={styles.board} ref={board}>
      <img
        className={styles.image}
        src={alias("api", `maps/${id}/icons/top-down.webp`)}
        draggable={false}
      />

      {overlay !== null && <MapSketchOverlay overlay={overlay} />}

      <svg
        className={styles.drawing}
        data-tool={tool}
        ref={svg}
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <MapSketchMarkerMasks />

        {elements.map((element) => (
          <MapSketchShape element={element} key={element.id} />
        ))}

        {draft !== null && <MapSketchShape element={draft} />}
      </svg>
    </div>
  );
}
