import { Dialog } from "radix-ui";
import { useEffect, useRef, type ReactNode } from "react";
import { bindSheetDismiss } from "../../core/bindSheetDismiss";
import { bindSheetScrollAway } from "../../core/bindSheetScrollAway";
import { ScrollerOrientation } from "../Scroller";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { SheetGrabber } from "../SheetGrabber";
import styles from "./index.module.css";

interface DialogSheetProps {
  children: ReactNode;
  // Called right before scrolling the page behind closes the sheet
  onScrollAway: () => void;
  // Off for content with controls stuck to the top, which would fade too
  startCurtain?: boolean;
}

// Wraps the children of a dialog's Content, letting it be dragged closed where
// it shows as a sheet. Everywhere else it has no boxes of its own
export function DialogSheet({
  children,
  onScrollAway,
  startCurtain,
}: DialogSheetProps) {
  const handle = useRef<HTMLButtonElement>(null!);
  const surface = useRef<HTMLDivElement>(null!);

  useEffect(() => {
    const grip = handle.current;

    return bindSheetDismiss({
      sheet: grip.parentElement!,
      grip,
      surface: surface.current,
    });
  }, []);

  useEffect(() => {
    const grip = handle.current;
    const overlay = grip.parentElement!.parentElement!;

    return bindSheetScrollAway(overlay, () => {
      onScrollAway();
      grip.click();
    });
  }, [onScrollAway]);

  return (
    <>
      <Dialog.Close ref={handle} className={styles.handle} tabIndex={-1}>
        <SheetGrabber />
      </Dialog.Close>

      <div ref={surface} className={styles.surface}>
        <ScrollerCurtains
          orientation={ScrollerOrientation.Vertical}
          startCurtain={startCurtain}
        />
        {children}
      </div>
    </>
  );
}
