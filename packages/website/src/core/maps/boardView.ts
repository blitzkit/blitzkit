import { clamp } from "three/src/math/MathUtils.js";
import { CAMERA_WHEEL_DOLLY_DISTANCE } from "../../config/camera";
import { MAP_BOARD_MAX_SCALE } from "../../config/mapCamera";
import { MapBoardMode, Maps } from "../../stores/maps";
import { PointerTracker } from "../three/pointerTracker";

// Pans and zooms the 2D map. It moves the board element itself, which is where
// MapViewFlight reads the pose to line the camera up with
export class MapBoardView {
  private scale = 1;
  // Relative to the unscaled board's side, so they survive a resize
  private x = 0;
  private y = 0;

  constructor(private readonly board: HTMLElement) {}

  connect(surface: HTMLElement) {
    const tracker = new PointerTracker(surface, {
      accepts(event) {
        return event.pointerType !== "mouse" || event.button <= 2;
      },

      start() {},

      move: (event, previous) => {
        const dx = event.clientX - previous.clientX;
        const dy = event.clientY - previous.clientY;

        if (tracker.pointers.length === 1) {
          const isPrimary = (event.buttons & 0b1) !== 0;

          // MapDrawingPen draws with these
          if (Maps.state.boardMode === MapBoardMode.Draw && isPrimary) return;

          this.pan(dx, dy);

          return;
        }

        const pinch = tracker.pinch(event, previous);

        if (pinch === null) return;

        this.pan(dx / 2, dy / 2);
        this.zoom(pinch.scale, pinch.centerX, pinch.centerY);
      },
    });

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();

      this.zoom(
        2 ** (-event.deltaY / CAMERA_WHEEL_DOLLY_DISTANCE),
        event.clientX,
        event.clientY,
      );
    };

    const disconnect = tracker.connect();

    surface.addEventListener("wheel", handleWheel);

    return () => {
      disconnect();
      surface.removeEventListener("wheel", handleWheel);
    };
  }

  private pan(dx: number, dy: number) {
    this.x += dx / this.board.offsetWidth;
    this.y += dy / this.board.offsetHeight;

    this.place();
  }

  // Keeps the point of the map under the given client position in place
  private zoom(factor: number, clientX: number, clientY: number) {
    const rect = this.board.getBoundingClientRect();
    const fromCenterX = clientX - (rect.left + rect.width / 2);
    const fromCenterY = clientY - (rect.top + rect.height / 2);

    const scale = clamp(this.scale * factor, 1, MAP_BOARD_MAX_SCALE);
    const applied = scale / this.scale;

    this.scale = scale;
    this.pan(fromCenterX * (1 - applied), fromCenterY * (1 - applied));
  }

  private place() {
    // The map always covers the area it takes up when zoomed out
    const limit = (this.scale - 1) / 2;

    this.x = clamp(this.x, -limit, limit);
    this.y = clamp(this.y, -limit, limit);

    this.board.style.translate = `${this.x * 100}% ${this.y * 100}%`;
    this.board.style.scale = `${this.scale}`;
    // For what keeps its size on the screen
    this.board.style.setProperty("--board-scale", `${this.scale}`);
  }
}
