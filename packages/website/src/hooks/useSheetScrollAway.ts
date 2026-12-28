import { useCallback, useRef } from "react";

// Pairs SheetBody's onScrollAway with the onCloseAutoFocus of the Radix panel
// around it
export function useSheetScrollAway(onCloseAutoFocus?: (event: Event) => void) {
  const scrolledAway = useRef(false);

  const handleScrollAway = useCallback(() => {
    scrolledAway.current = true;
  }, []);

  const handleCloseAutoFocus = useCallback(
    (event: Event) => {
      onCloseAutoFocus?.(event);

      // Focusing the trigger would scroll the page back to it
      if (scrolledAway.current) event.preventDefault();
    },
    [onCloseAutoFocus],
  );

  return { handleScrollAway, handleCloseAutoFocus };
}
