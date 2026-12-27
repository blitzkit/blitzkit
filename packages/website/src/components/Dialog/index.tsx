import { Dialog as _ } from "radix-ui";
import { useCallback, useRef, type ComponentProps } from "react";
import { focusPanel } from "../../core/focusPanel";
import { composeRadixComponents } from "../../ui/compose";
import { withPanelVariant } from "../../ui/panelVariant";
import { DialogActions } from "../DialogActions";
import { DialogBody } from "../DialogBody";
import { DialogField } from "../DialogField";
import { DialogHeader } from "../DialogHeader";
import { SheetBody } from "../SheetBody";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);
const Panel = withPanelVariant(Parts.Content);

interface ContentProps
  extends
    ComponentProps<typeof Panel>,
    Pick<ComponentProps<typeof SheetBody>, "scrolls" | "startCurtain"> {}

function Content({
  children,
  onCloseAutoFocus,
  scrolls = false,
  startCurtain,
  ...props
}: ContentProps) {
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

  return (
    <Panel
      onOpenAutoFocus={focusPanel}
      {...props}
      onCloseAutoFocus={handleCloseAutoFocus}
      data-scrolls={scrolls}
    >
      <SheetBody
        Close={_.Close}
        onScrollAway={handleScrollAway}
        scrolls={scrolls}
        startCurtain={startCurtain}
      >
        {children}
      </SheetBody>
    </Panel>
  );
}

// The extra parts live in their own components, shared by every dialog-like surface
export const Dialog = {
  ...Parts,

  Content,

  Header: DialogHeader,
  Body: DialogBody,
  Actions: DialogActions,
  Field: DialogField,
};
