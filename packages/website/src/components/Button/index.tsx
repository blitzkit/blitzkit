import { Slot } from "radix-ui";
import { Children, type ComponentProps, type ReactNode } from "react";
import {
  backgroundVariantAttributes,
  type BackgroundVariant,
} from "../../ui/backgroundVariant";
import { classNames } from "../../ui/classNames";
import type { Color } from "../../ui/color";
import styles from "./index.module.css";

// TODO: handle focus outline styles across the websites

export interface ButtonProps extends ComponentProps<"button"> {
  color?: Color;
  radius?: `${1 | 2 | 3}` | "max";
  variant?: BackgroundVariant;
  size?: "regular" | "minor" | "major";
  highContrast?: boolean;
  evenPadding?: boolean;
  selected?: boolean;
  asChild?: boolean;

  listChild?: "horizontal" | "vertical";
  parentListChild?: "horizontal" | "vertical";
}

export function Button({
  className,
  color,
  variant = "solid",
  radius = "max",
  size = "regular",
  evenPadding,
  selected,
  asChild,

  listChild,
  parentListChild,
  highContrast,
  children,
  ...props
}: ButtonProps) {
  const nodes = Children.toArray(children);
  const textStart = isText(nodes[0]);
  const textEnd = isText(nodes[nodes.length - 1]);
  const Component = asChild ? Slot.Root : "button";

  return (
    <Component
      className={classNames("composable-radius", styles.button, className)}
      {...backgroundVariantAttributes({ variant, color, highContrast })}
      data-radius={radius}
      data-size={size === "regular" ? undefined : size}
      data-list-child={listChild}
      data-parent-list-child={parentListChild}
      data-even-padding={evenPadding || undefined}
      data-selected={selected}
      data-text-start={textStart || undefined}
      data-text-end={textEnd || undefined}
      {...props}
    >
      {children}
    </Component>
  );
}

function isText(node: ReactNode) {
  return typeof node === "string" || typeof node === "number";
}
