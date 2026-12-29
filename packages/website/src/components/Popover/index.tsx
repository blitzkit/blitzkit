import { Popover as _ } from "radix-ui";
import type { ComponentProps } from "react";
import { focusPanel } from "../../core/focusPanel";
import { useIsSheet } from "../../hooks/useIsSheet";
import { useSheetScrollAway } from "../../hooks/useSheetScrollAway";
import { composeRadixComponents } from "../../ui/compose";
import { withPanelVariant } from "../../ui/panelVariant";
import { DialogActions } from "../DialogActions";
import { DialogBackClose } from "../DialogBackClose";
import { DialogBody } from "../DialogBody";
import { DialogField } from "../DialogField";
import { DialogHeader } from "../DialogHeader";
import { SheetBody } from "../SheetBody";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);
const Panel = withPanelVariant(Parts.Content);

// Modal as a sheet, so the page behind it is locked like it is behind a dialog
function Root(props: ComponentProps<typeof _.Root>) {
  const sheet = useIsSheet();

  return <_.Root modal={sheet} {...props} />;
}

interface ContentProps extends ComponentProps<typeof Parts.Content> {
  fixedWidth?: boolean;
}

function Content({
  children,
  fixedWidth = false,
  onCloseAutoFocus,
  ...props
}: ContentProps) {
  const sheet = useIsSheet();
  const { handleScrollAway, handleCloseAutoFocus } =
    useSheetScrollAway(onCloseAutoFocus);

  return (
    <Panel
      onOpenAutoFocus={focusPanel}
      {...props}
      onCloseAutoFocus={handleCloseAutoFocus}
      data-fixed-width={fixedWidth}
    >
      {sheet ? (
        <>
          <DialogBackClose Close={_.Close} />

          <SheetBody Close={_.Close} onScrollAway={handleScrollAway}>
            {children}
          </SheetBody>
        </>
      ) : (
        children
      )}
    </Panel>
  );
}

// The extra parts live in their own components, shared by every dialog-like surface
export const Popover = {
  ...Parts,

  Root,
  Content,

  Header: DialogHeader,
  Body: DialogBody,
  Actions: DialogActions,
  Field: DialogField,
};
