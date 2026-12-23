import { Tooltip as _ } from "radix-ui";
import { useCallback, useRef, useState, type ReactNode } from "react";
import { PAGE_PADDING, ROOT_FONT_SIZE } from "../../config/styles";
import { isFinePointer } from "../../core/isFinePointer";
import { composeRadixComponents } from "../../ui/compose";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);

const COLLISION_PADDING = PAGE_PADDING * ROOT_FONT_SIZE;

interface Props extends _.TooltipContentProps {
  tooltip: ReactNode;
  open?: boolean;
  fixedWidth?: boolean;
}

export function Tooltip({
  children,
  tooltip,
  open,
  fixedWidth = false,
  ...props
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const isHovered = useRef(false);

  const handleOpenChange = useCallback((open: boolean) => {
    // Radix closes on click, even though the pointer is still on the trigger
    if (!open && isHovered.current) return;

    // Radix skips touch hovers, but the focus from a tap would still open it
    setIsOpen(open && isFinePointer());
  }, []);

  const handleEnter = useCallback(() => {
    isHovered.current = true;
  }, []);
  const handleLeave = useCallback(() => {
    isHovered.current = false;
  }, []);

  return (
    <Parts.Provider delayDuration={0} disableHoverableContent>
      <Parts.Root open={open ?? isOpen} onOpenChange={handleOpenChange}>
        <Parts.Trigger
          asChild
          onPointerEnter={handleEnter}
          onPointerLeave={handleLeave}
        >
          <div>{children}</div>
        </Parts.Trigger>

        <Parts.Portal>
          <Parts.Content
            sideOffset={6}
            collisionPadding={COLLISION_PADDING}
            onEscapeKeyDown={handleLeave}
            {...props}
            data-fixed-width={fixedWidth}
            data-theme-inverted
          >
            {tooltip}
            <Parts.Arrow />
          </Parts.Content>
        </Parts.Portal>
      </Parts.Root>
    </Parts.Provider>
  );
}
