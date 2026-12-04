import { DropdownMenu as _ } from "radix-ui";
import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import { composeRadixComponents } from "../../ui/compose";
import { ScrollerOrientation } from "../Scroller";
import { ScrollerCurtains } from "../ScrollerCurtains";
import styles from "./index.module.css";

const composed = composeRadixComponents(_, styles);

// Trailing text pushed to the right of an item, like flags or shortcuts
export function Discriminator({ className, ...props }: ComponentProps<"span">) {
  return (
    <span className={classNames(styles.discriminator, className)} {...props} />
  );
}

// Scrolls the items inside the content's rounded frame so the curtains fade
// them into its background instead of fading the frame itself
function Viewport({ children }: ComponentProps<"div">) {
  return (
    <div className={styles.viewport}>
      {children}
      <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
    </div>
  );
}

function Content({
  children,
  ...props
}: ComponentProps<typeof composed.Content>) {
  return (
    <composed.Content {...props}>
      <Viewport>{children}</Viewport>
    </composed.Content>
  );
}

function SubContent({
  children,
  ...props
}: ComponentProps<typeof composed.SubContent>) {
  return (
    <composed.SubContent {...props}>
      <Viewport>{children}</Viewport>
    </composed.SubContent>
  );
}

export const DropdownMenu = {
  ...composed,

  Content,
  SubContent,
  Discriminator,
};
