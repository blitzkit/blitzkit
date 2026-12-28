import { useEffect } from "react";
import { redoDrawing, undoDrawing } from "../core/maps/drawingHistory";

export function useMapDrawingShortcuts(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (!event.ctrlKey && !event.metaKey) return;

      // Text fields undo their own typing
      if (
        event.target instanceof HTMLInputElement &&
        event.target.type === "text"
      ) {
        return;
      }

      switch (event.key.toLowerCase()) {
        case "z": {
          event.preventDefault();

          if (event.shiftKey) redoDrawing();
          else undoDrawing();

          break;
        }

        case "y": {
          event.preventDefault();
          redoDrawing();

          break;
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [enabled]);
}
