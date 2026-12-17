import { Popover as _ } from "radix-ui";
import { composeRadixComponents } from "../../ui/compose";
import { withPanelVariant } from "../../ui/panelVariant";
import type { ButtonProps } from "../Button";
import { DialogActions } from "../DialogActions";
import { DialogBody } from "../DialogBody";
import { DialogCloseButton } from "../DialogCloseButton";
import { DialogField } from "../DialogField";
import { DialogHeader } from "../DialogHeader";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);
const Content = withPanelVariant(Parts.Content);

function CloseButton(props: ButtonProps) {
  return (
    <_.Close asChild>
      <DialogCloseButton {...props} />
    </_.Close>
  );
}

// The extra parts live in their own components, shared by every dialog-like surface
export const Popover = {
  ...Parts,

  Content,

  Header: DialogHeader,
  Body: DialogBody,
  Actions: DialogActions,
  Field: DialogField,
  CloseButton,
};
