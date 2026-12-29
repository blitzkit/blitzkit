interface PointerTrackerListener {
  accepts(event: PointerEvent): boolean;
  start(event: PointerEvent): void;
  move(event: PointerEvent, previous: PointerEvent): void;
}

interface Pinch {
  // How much further apart the pointers got
  scale: number;
  // How far they turned about each other, clockwise, in radians
  angle: number;
  centerX: number;
  centerY: number;
}

// Follows every pointer pressed on an element until it's let go, even outside
// of the element
export class PointerTracker {
  // The latest event of each held pointer, in the order they were pressed
  readonly pointers: PointerEvent[] = [];

  constructor(
    private readonly element: HTMLElement,
    private readonly listener: PointerTrackerListener,
  ) {}

  connect() {
    // like OrbitControls, this drives an element it doesn't render, so it sets
    // the touch-action itself; without it the browser scrolls and cancels drags
    const touchAction = this.element.style.touchAction;

    this.element.style.touchAction = "none";
    this.element.addEventListener("pointerdown", this.handlePointerDown);
    this.element.addEventListener("contextmenu", this.handleContextMenu);

    return () => {
      this.element.style.touchAction = touchAction;
      this.element.removeEventListener("pointerdown", this.handlePointerDown);
      this.element.removeEventListener("contextmenu", this.handleContextMenu);
      this.release();
    };
  }

  release = () => {
    this.pointers.length = 0;

    window.removeEventListener("pointermove", this.handlePointerMove);
    window.removeEventListener("pointerup", this.handlePointerUp);
    window.removeEventListener("pointercancel", this.handlePointerUp);
    window.removeEventListener("blur", this.release);
  };

  // Only the first two pointers pinch; moving any extra one returns null
  pinch(event: PointerEvent, previous: PointerEvent) {
    const index = this.pointers.indexOf(event);

    if (index > 1) return null;

    const other = this.pointers[1 - index];
    const previousX = previous.clientX - other.clientX;
    const previousY = previous.clientY - other.clientY;
    const x = event.clientX - other.clientX;
    const y = event.clientY - other.clientY;

    return {
      scale: Math.hypot(x, y) / Math.hypot(previousX, previousY),
      angle: Math.atan2(
        previousX * y - previousY * x,
        previousX * x + previousY * y,
      ),
      centerX: (event.clientX + other.clientX) / 2,
      centerY: (event.clientY + other.clientY) / 2,
    } satisfies Pinch;
  }

  private indexOf(event: PointerEvent) {
    return this.pointers.findIndex(
      (pointer) => pointer.pointerId === event.pointerId,
    );
  }

  private handlePointerDown = (event: PointerEvent) => {
    if (this.indexOf(event) !== -1 || !this.listener.accepts(event)) return;

    if (this.pointers.length === 0) {
      window.addEventListener("pointermove", this.handlePointerMove);
      window.addEventListener("pointerup", this.handlePointerUp);
      window.addEventListener("pointercancel", this.handlePointerUp);
      window.addEventListener("blur", this.release);
    }

    this.pointers.push(event);
    this.listener.start(event);
  };

  private handlePointerMove = (event: PointerEvent) => {
    const index = this.indexOf(event);

    if (index === -1) return;

    event.preventDefault();

    // a release outside the browser window never fires pointerup
    if (event.pointerType === "mouse" && event.buttons === 0) {
      this.release();

      return;
    }

    const previous = this.pointers[index];

    this.pointers[index] = event;
    this.listener.move(event, previous);
  };

  private handlePointerUp = (event: PointerEvent) => {
    const index = this.indexOf(event);

    if (index === -1) return;

    this.pointers.splice(index, 1);

    if (this.pointers.length === 0) this.release();
  };

  private handleContextMenu = (event: Event) => {
    event.preventDefault();
  };
}
