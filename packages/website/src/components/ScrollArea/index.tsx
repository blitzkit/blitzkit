import { ScrollArea as _ } from "radix-ui";
import { useCallback, useRef, type RefObject } from "react";
import {
  ScrollerOrientation,
  useScrollerCurtains,
} from "../../hooks/useScrollerCurtains";
import { composeRadixComponents } from "../../ui/compose";
import curtains from "../../ui/scrollerCurtains.module.css";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);

interface ScrollAreaProps extends _.ScrollAreaProps {
  scrollbars?: ScrollerOrientation;
  viewportRef?: RefObject<HTMLDivElement>;
  viewportId?: string;
  hideScrollbars?: boolean;
  startCurtain?: boolean;
}

export function ScrollArea({
  children,
  type,
  scrollHideDelay = type === "scroll" ? undefined : 0,
  scrollbars = ScrollerOrientation.Both,
  viewportRef,
  viewportId,
  hideScrollbars = false,
  startCurtain = true,
  ...props
}: ScrollAreaProps) {
  const ownViewport = useRef<HTMLDivElement>(null!);
  const viewport = viewportRef ?? ownViewport;

  const getScroller = useCallback(() => viewport.current, [viewport]);

  useScrollerCurtains(getScroller, { orientation: scrollbars });

  return (
    <Parts.Root
      {...props}

      type={type}
      scrollHideDelay={scrollHideDelay}
      data-hide-scrollbars={hideScrollbars}
    >
      <Parts.Viewport
        ref={viewport}
        id={viewportId}
        className={curtains.target}
        data-orientation={scrollbars}
        data-start-curtain={startCurtain}
      >
        {children}
      </Parts.Viewport>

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
