import { Select as _ } from "radix-ui";
import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import { composeRadixComponents } from "../../ui/compose";
import { Button, type ButtonProps } from "../Button";
import { Discriminator } from "../DropdownMenu";
import { ScrollerOrientation } from "../../hooks/useScrollerCurtains";
import { ScrollerCurtains } from "../ScrollerCurtains";
import styles from "./index.module.css";

const composed = composeRadixComponents(_, styles, {
  Content: { position: "popper", align: "center" },
});

interface SelectTriggerProps
  extends ComponentProps<typeof _.Trigger>, Pick<ButtonProps, "variant"> {}

function Trigger({
  className,
  children,
  variant = "surface",
  ...props
}: SelectTriggerProps) {
  return (
    <_.Trigger asChild {...props}>
      <Button
        variant={variant}
        color="gray"
        className={classNames(styles.Trigger, className)}
      >
        {children}
      </Button>
    </_.Trigger>
  );
}

// Radix's viewport is the scroller here, so the curtains go straight inside it
// and it takes the dropdown's viewport styles
function Viewport({
  className,
  children,
  ...props
}: ComponentProps<typeof composed.Viewport>) {
  return (
    <composed.Viewport
      className={classNames(styles.viewport, className)}
      {...props}
    >
      {children}
      <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
    </composed.Viewport>
  );
}

// TODO: use scroller curtains in context menus too
export const Select = {
  ...composed,

  Discriminator,
  Trigger,
  Viewport,
};
