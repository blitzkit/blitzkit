import { ScrollArea as _ } from "radix-ui";
import { useCallback, useRef } from "react";
import {
  ScrollerOrientation,
  useScrollerCurtains,
} from "../../hooks/useScrollerCurtains";
import { composeRadixComponents } from "../../ui/compose";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);

interface ScrollAreaProps extends _.ScrollAreaProps {
  scrollbars?: ScrollerOrientation;
}

export function ScrollArea({
  children,
  type,
  scrollHideDelay = type === "scroll" ? undefined : 0,
  scrollbars = ScrollerOrientation.Both,
  ...props
}: ScrollAreaProps) {
  const viewport = useRef<HTMLDivElement>(null!);

  const getScroller = useCallback(() => viewport.current, []);

  useScrollerCurtains(getScroller, { orientation: scrollbars });

  return (
    <Parts.Root type={type} scrollHideDelay={scrollHideDelay} {...props}>
      <Parts.Viewport ref={viewport}>{children}</Parts.Viewport>

      {scrollbars !== ScrollerOrientation.Vertical && (
        <Parts.Scrollbar orientation="horizontal">
          <Parts.Thumb />
        </Parts.Scrollbar>
      )}

      {scrollbars !== ScrollerOrientation.Horizontal && (
        <Parts.Scrollbar orientation="vertical">
          <Parts.Thumb />
        </Parts.Scrollbar>
      )}

      {scrollbars === ScrollerOrientation.Both && <Parts.Corner />}
    </Parts.Root>
  );
}
