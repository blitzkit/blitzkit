import { AlertDialog as _ } from "radix-ui";
import type { ComponentProps } from "react";
import { focusPanel } from "../../core/focusPanel";
import { composeRadixComponents } from "../../ui/compose";
import { withPanelVariant } from "../../ui/panelVariant";
import { DialogActions } from "../DialogActions";
import { DialogBody } from "../DialogBody";
import { DialogField } from "../DialogField";
import { DialogHeader } from "../DialogHeader";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);
const Panel = withPanelVariant(Parts.Content);

function Content(props: ComponentProps<typeof Panel>) {
  return <Panel onOpenAutoFocus={focusPanel} {...props} />;
}

// TODO: figoure out tree shaking for these kinds of wrapped components
// The extra parts live in their own components, shared by every dialog-like surface
export const AlertDialog = {
  ...Parts,

  Content,

  Header: DialogHeader,
  Body: DialogBody,
  Actions: DialogActions,
  Field: DialogField,
};
