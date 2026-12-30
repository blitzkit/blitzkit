import { round } from "lodash-es";
import {
  MAP_DRAWING_BOARD_SIZE,
  MAP_DRAWING_MIN_POINT_DISTANCE,
  MAP_DRAWING_POINT_DECIMALS,
} from "../../config/mapDrawing";
import { MapBoardMode, Maps } from "../../stores/maps";
import type { MapStrokePoint } from "../../types/mapStroke";
import { addStroke } from "./drawingHistory";

// Turns drags over the 2D map into strokes while it is in draw mode
export class MapDrawingPen {
  private pointerId: number | null = null;

  constructor(private readonly board: HTMLElement) {}

  connect(surface: HTMLElement) {
    surface.addEventListener("pointerdown", this.handlePointerDown);
    window.addEventListener("pointermove", this.handlePointerMove);
    window.addEventListener("pointerup", this.handlePointerUp);
    window.addEventListener("pointercancel", this.discard);
    window.addEventListener("blur", this.discard);

    return () => {
      surface.removeEventListener("pointerdown", this.handlePointerDown);
      window.removeEventListener("pointermove", this.handlePointerMove);
      window.removeEventListener("pointerup", this.handlePointerUp);
      window.removeEventListener("pointercancel", this.discard);
      window.removeEventListener("blur", this.discard);
      this.discard();
    };
  }

  private toPoint(event: PointerEvent, rect: DOMRect) {
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;

    return [
      round(x * MAP_DRAWING_BOARD_SIZE, MAP_DRAWING_POINT_DECIMALS),
      round(y * MAP_DRAWING_BOARD_SIZE, MAP_DRAWING_POINT_DECIMALS),
      round(event.pressure, MAP_DRAWING_POINT_DECIMALS),
    ] satisfies MapStrokePoint;
  }

  private handlePointerDown = (event: PointerEvent) => {
    // A second finger pinches the map instead
    if (this.pointerId !== null) {
      this.discard();

      return;
    }

    // Any finger after the first isn't primary, so the ones left over from a
    // pinch don't draw
    if (
      Maps.state.boardMode !== MapBoardMode.Draw ||
      event.button !== 0 ||
      !event.isPrimary
    ) {
      return;
    }

    const point = this.toPoint(event, this.board.getBoundingClientRect());

    this.pointerId = event.pointerId;

    Maps.mutate((draft) => {
      draft.drawing.current = {
        color: draft.drawing.color,
        points: [point],
        simulatePressure: event.pointerType !== "pen",
      };
    });
  };

  private handlePointerMove = (event: PointerEvent) => {
    if (event.pointerId !== this.pointerId) return;

    const rect = this.board.getBoundingClientRect();
    let events = [event];

    // The browser merges moves into one per frame, which cuts fast curves.
    // Safari can't tell them apart before 18.2
    if ("getCoalescedEvents" in event) {
      const coalesced = event.getCoalescedEvents();

      if (coalesced.length > 0) events = coalesced;
    }

    const points: MapStrokePoint[] = [];
    let last = Maps.state.drawing.current!.points.at(-1)!;

    for (const event of events) {
      const point = this.toPoint(event, rect);
      const distance = Math.hypot(point[0] - last[0], point[1] - last[1]);

      if (distance < MAP_DRAWING_MIN_POINT_DISTANCE) continue;

      points.push(point);
      last = point;
    }

    if (points.length === 0) return;

    Maps.mutate((draft) => {
      draft.drawing.current!.points.push(...points);
    });
  };

  private handlePointerUp = (event: PointerEvent) => {
    if (event.pointerId !== this.pointerId) return;

    addStroke(Maps.state.drawing.current!);
    this.discard();
  };

  private discard = () => {
    if (this.pointerId === null) return;

    this.pointerId = null;

    Maps.mutate((draft) => {
      draft.drawing.current = null;
    });
  };
}
