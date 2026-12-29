import { useEffect } from "react";
import { bindBackClose } from "../core/backClose";

// Closes a surface when going back, for as long as it's open
export function useBackClose(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;

    return bindBackClose(close);
  }, [open, close]);
}
