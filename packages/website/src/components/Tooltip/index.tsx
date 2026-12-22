import { Tooltip as _ } from "radix-ui";
import {
  useCallback,
  useRef,
  useState,
  type ComponentProps,
  type PointerEvent,
  type ReactNode,
} from "react";
import { composeRadixComponents } from "../../ui/compose";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);

interface Props extends _.TooltipContentProps {
  tooltip: ReactNode;
  open?: boolean;
}

type ContentProps = ComponentProps<typeof _.Content>;
type PointerDownOutsideHandler = NonNullable<
  ContentProps["onPointerDownOutside"]
>;
type EscapeKeyDownHandler = NonNullable<ContentProps["onEscapeKeyDown"]>;

// Radix never opens for touch: it skips touch hovers, and a tap's click closes
// what its focus opened. So its requests are ignored from the moment a trigger
// is touched until something else is, and a finished tap opens it instead
export function Tooltip({
  children,
  tooltip,
  open,
  onPointerDownOutside,
  onEscapeKeyDown,
  ...props
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const trigger = useRef<HTMLDivElement>(null);
  const isTouched = useRef(false);

  const handleOpenChange = useCallback((open: boolean) => {
    if (!isTouched.current) setIsOpen(open);
  }, []);

  const handlePointerEnter = useCallback((event: PointerEvent) => {
    isTouched.current = event.pointerType === "touch";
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
      isTouched.current = false;
    },
    [onEscapeKeyDown],
  );

  return (
    <Parts.Provider delayDuration={0} disableHoverableContent>
      <Parts.Root open={open ?? isOpen} onOpenChange={handleOpenChange}>
        <Parts.Trigger
          asChild
          onPointerEnter={handlePointerEnter}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          <div ref={trigger}>{children}</div>
        </Parts.Trigger>

        <Parts.Portal>
          <Parts.Content
            sideOffset={6}
            {...props}
            onPointerDownOutside={handlePointerDownOutside}
            onEscapeKeyDown={handleEscapeKeyDown}
          >
            {tooltip}
            <Parts.Arrow />
          </Parts.Content>
        </Parts.Portal>
      </Parts.Root>
    </Parts.Provider>
  );
}
