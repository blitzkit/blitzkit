import { clamp } from "lodash-es";
import {
  useCallback,
  useState,
  type FocusEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import styles from "./index.module.css";

interface TooltipSimpleProps {
  tooltip: ReactNode;
  // a single element, which the tooltip shows above
  children: ReactNode;
}

// For when hundreds render at once, where Tooltip's Radix parts are too slow.
// Only for mice and keyboards, and nothing but the wrapper exists until it shows
export function TooltipSimple({ tooltip, children }: TooltipSimpleProps) {
  const [anchor, setAnchor] = useState<Element | null>(null);

  const handlePointerEnter = useCallback((event: PointerEvent) => {
    if (event.pointerType === "touch") return;

    setAnchor(event.currentTarget.firstElementChild);
  }, []);
  const handleFocus = useCallback((event: FocusEvent) => {
    if (!event.target.matches(":focus-visible")) return;

    setAnchor(event.currentTarget.firstElementChild);
  }, []);
  const hide = useCallback(() => setAnchor(null), []);
  const place = useCallback(
    (element: HTMLDivElement | null) => {
      if (element === null || anchor === null) return;

      // the top layer keeps it from being clipped by scrollers
      element.showPopover();

      const box = anchor.getBoundingClientRect();
      const center = box.left + box.width / 2;
      const reach = element.offsetWidth / 2;
      const x = clamp(center, reach, window.innerWidth - reach);

      element.style.setProperty("--x", `${x}px`);
      element.style.setProperty("--y", `${box.top}px`);
      element.style.setProperty("--arrow-shift", `${center - x}px`);
    },
    [anchor],
  );

  return (
    <div
      className={styles.wrapper}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={hide}
      onFocus={handleFocus}
      onBlur={hide}
    >
      {children}

      {anchor !== null && (
        <div ref={place} className={styles.tooltip} popover="manual">
          {tooltip}
          <div className={styles.arrow} />
        </div>
      )}
    </div>
  );
}
