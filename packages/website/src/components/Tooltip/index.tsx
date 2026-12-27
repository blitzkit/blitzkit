import { Tooltip as _ } from "radix-ui";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { forwardTap } from "../../core/forwardTap";
import { isFinePointer } from "../../core/isFinePointer";
import { ScrollerOrientation } from "../../hooks/useScrollerCurtains";
import { composeRadixComponents } from "../../ui/compose";
import { ScrollerCurtains } from "../ScrollerCurtains";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);

interface Props extends _.TooltipContentProps {
  tooltip: ReactNode;
  open?: boolean;
  fixedWidth?: boolean;
}

export type PointerDownOutsideHandler = NonNullable<
  Props["onPointerDownOutside"]
>;
type EscapeKeyDownHandler = NonNullable<Props["onEscapeKeyDown"]>;

// Radix never opens for touch: it skips touch hovers, and a tap's click closes
// what its focus opened. So its requests are ignored from the moment a trigger
// is touched until something else is, and a finished tap opens it instead
export function Tooltip({
  children,
  tooltip,
  open,
  fixedWidth = false,
  onPointerDownOutside,
  onEscapeKeyDown,
  ...props
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const trigger = useRef<HTMLDivElement>(null);
  const isHovered = useRef(false);
  const isTouched = useRef(false);

  const handleOpenChange = useCallback((open: boolean) => {
    if (isTouched.current) return;

    // Radix closes on click, even though the pointer is still on the trigger
    if (!open && isHovered.current) return;

    // Focus moved by code, like into an opened dialog, would open it on touch
    // screens too
    setIsOpen(open && isFinePointer());
  }, []);

  const handlePointerEnter = useCallback((event: PointerEvent) => {
    isTouched.current = event.pointerType === "touch";
    isHovered.current = !isTouched.current;
  }, []);

  const handlePointerLeave = useCallback(() => {
    isHovered.current = false;
  }, []);

  const handlePointerUp = useCallback((event: PointerEvent) => {
    if (event.pointerType === "touch") setIsOpen(true);
  }, []);

  // The browser cancels the pointer when a touch turns into a scroll
  const handlePointerCancel = useCallback(() => setIsOpen(false), []);

  const handlePointerDownOutside = useCallback<PointerDownOutsideHandler>(
    (event) => {
      onPointerDownOutside?.(event);

      const target = event.detail.originalEvent.target as Node;

      if (!trigger.current!.contains(target)) isTouched.current = false;
    },
    [onPointerDownOutside],
  );

  const handleEscapeKeyDown = useCallback<EscapeKeyDownHandler>(
    (event) => {
      onEscapeKeyDown?.(event);

      isHovered.current = false;
      isTouched.current = false;
    },
    [onEscapeKeyDown],
  );

  // Radix asks to close on these scrolls too, but handleOpenChange ignores it
  // while the trigger is hovered or touched
  useEffect(() => {
    if (!isOpen) return;

    const handleScroll = (event: Event) => {
      const scroller = event.target as Node;

      if (scroller.contains(trigger.current)) setIsOpen(false);
    };

    window.addEventListener("scroll", handleScroll, { capture: true });

    return () => {
      window.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, [isOpen]);

  return (
    <Parts.Provider delayDuration={0} disableHoverableContent>
      <Parts.Root open={open ?? isOpen} onOpenChange={handleOpenChange}>
        <Parts.Trigger
          asChild
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          <div ref={trigger}>{children}</div>
        </Parts.Trigger>

        <Parts.Portal>
          <div className={styles.portal}>
            <Parts.Content
              hideWhenDetached
              sideOffset={6}
              {...props}
              onPointerDownOutside={handlePointerDownOutside}
              onEscapeKeyDown={handleEscapeKeyDown}
              onClick={forwardTap}
              data-fixed-width={fixedWidth}
              data-theme-inverted
            >
              <div className={styles.viewport}>
                {tooltip}
                <ScrollerCurtains orientation={ScrollerOrientation.Vertical} />
              </div>

              <Parts.Arrow />
            </Parts.Content>
          </div>
        </Parts.Portal>
      </Parts.Root>
    </Parts.Provider>
  );
}
