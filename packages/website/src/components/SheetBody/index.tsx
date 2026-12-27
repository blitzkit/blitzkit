import {
  useEffect,
  useRef,
  type ComponentProps,
  type ComponentType,
  type ReactNode,
} from "react";
import { bindSheetDismiss } from "../../core/bindSheetDismiss";
import { bindSheetScrollAway } from "../../core/bindSheetScrollAway";
import { ScrollerOrientation } from "../../hooks/useScrollerCurtains";
import { ScrollArea } from "../ScrollArea";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { SheetGrabber } from "../SheetGrabber";
import styles from "./index.module.css";

interface SheetBodyProps {
  children: ReactNode;
  // Stays above what scrolls
  pinned?: ReactNode;
  // The handle's element, for surfaces with a closing primitive of their own.
  // The rest close in onClose
  Close?: "button" | ComponentType<ComponentProps<"button">>;
  onClose?: () => void;
  // Given by sheets inside an overlay. Called right before scrolling the page
  // behind closes the sheet
  onScrollAway?: () => void;
  // Whether it also scrolls where it doesn't show as a sheet
  scrolls?: boolean;
  // Off for content with controls stuck to the top, which would fade too
  startCurtain?: boolean;
}

// The contents of a panel that can be dragged closed where it shows as a sheet
export function SheetBody({
  children,
  pinned,
  Close = "button",
  onClose,
  onScrollAway,
  scrolls = false,
  startCurtain,
}: SheetBodyProps) {
  const handle = useRef<HTMLButtonElement>(null!);
  const surface = useRef<HTMLDivElement>(null!);

  useEffect(() => {
    const grip = handle.current;

    return bindSheetDismiss({
      sheet: grip.parentElement!,
      grip,
      surface: surface.current,
    });
  }, [scrolls]);

  useEffect(() => {
    if (onScrollAway === undefined) return;

    const grip = handle.current;
    const overlay = grip.parentElement!.parentElement!;

    return bindSheetScrollAway(overlay, () => {
      onScrollAway();
      grip.click();
    });
  }, [onScrollAway]);

  return (
    <>
      <Close
        ref={handle}
        type="button"
        className={styles.handle}
        tabIndex={-1}
        onClick={onClose}
      >
        <SheetGrabber />
      </Close>

      {pinned}

      {scrolls && (
        <div className={styles.frame}>
          <ScrollArea
            className={styles.scroller}
            scrollbars={ScrollerOrientation.Vertical}
            viewportRef={surface}
            startCurtain={startCurtain}
          >
            <div className={styles.content}>{children}</div>
          </ScrollArea>
        </div>
      )}

      {!scrolls && (
        <div ref={surface} className={styles.surface}>
          <ScrollerCurtains
            orientation={ScrollerOrientation.Vertical}
            startCurtain={startCurtain}
          />
          {children}
        </div>
      )}
    </>
  );
}
