import { Tooltip as _ } from "radix-ui";
import { useCallback, useState, type ReactNode } from "react";
import { PAGE_PADDING, ROOT_FONT_SIZE } from "../../config/styles";
import { isFinePointer } from "../../core/isFinePointer";
import { classNames } from "../../ui/classNames";
import { composeRadixComponents } from "../../ui/compose";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);

const COLLISION_PADDING = PAGE_PADDING * ROOT_FONT_SIZE;

interface Props extends _.TooltipContentProps {
  tooltip: ReactNode;
  open?: boolean;
}

export function Tooltip({
  children,
  tooltip,
  open,
  className,
  ...props
}: Props) {
  const [isOpen, setIsOpen] = useState(false);

  // Radix skips touch hovers, but the focus from a tap would still open it
  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open && isFinePointer());
  }, []);

  return (
    <Parts.Provider delayDuration={0} disableHoverableContent>
      <Parts.Root open={open ?? isOpen} onOpenChange={handleOpenChange}>
        <Parts.Trigger asChild>
          <div>{children}</div>
        </Parts.Trigger>

        <Parts.Portal>
          <Parts.Content
            sideOffset={6}
            collisionPadding={COLLISION_PADDING}
            className={classNames("light", className)}
            {...props}
          >
            {tooltip}
            <Parts.Arrow />
          </Parts.Content>
        </Parts.Portal>
      </Parts.Root>
    </Parts.Provider>
  );
}
