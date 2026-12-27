import type { ComponentProps } from "react";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

export enum StickyControlsSurface {
  Page = "page",
  Dialog = "dialog",
}

interface StickyControlsProps extends ComponentProps<"div"> {
  // Which surface it sticks within, deciding its offset and background
  surface: StickyControlsSurface;
  // Lets the content reach the screen edges, for controls that scroll sideways
  // and pad themselves in
  bleed?: boolean;
}

// Search and filter controls, stuck flush to the top while the results scroll
export function StickyControls({
  surface,
  bleed = false,
  className,
  ...props
}: StickyControlsProps) {
  return (
    <div
      className={classNames(styles.controls, className)}
      data-surface={surface}
      data-bleed={bleed}
      {...props}
    />
  );
}
