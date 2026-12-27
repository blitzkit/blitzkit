import { ContextMenu as _ } from "radix-ui";
import { composeRadixComponents } from "../../ui/compose";
import { composeMenuSheet } from "../../ui/composeMenuSheet";
import { Discriminator } from "../DropdownMenu";
import styles from "./index.module.css";

const composed = composeRadixComponents(_, styles);

export const ContextMenu = {
  ...composeMenuSheet(composed, styles),
  Discriminator,
};
