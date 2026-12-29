import { Dialog as _ } from "radix-ui";
import type { ComponentProps } from "react";
import { focusPanel } from "../../core/focusPanel";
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

interface ContentProps
  extends
    ComponentProps<typeof Panel>,
    Pick<ComponentProps<typeof SheetBody>, "pinned" | "startCurtain"> {}

function Content({
  children,
  onCloseAutoFocus,
  pinned,
  startCurtain,
  ...props
}: ContentProps) {
  const { handleScrollAway, handleCloseAutoFocus } =
    useSheetScrollAway(onCloseAutoFocus);

  return (
    <Panel
      onOpenAutoFocus={focusPanel}
      {...props}
      onCloseAutoFocus={handleCloseAutoFocus}
    >
      <DialogBackClose Close={_.Close} />

      <SheetBody
        Close={_.Close}
        onScrollAway={handleScrollAway}
        pinned={pinned}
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
