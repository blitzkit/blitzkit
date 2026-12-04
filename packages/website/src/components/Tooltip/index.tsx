import { Tooltip as _ } from "radix-ui";
import type { ReactNode } from "react";
import { composeRadixComponents } from "../../ui/compose";
import styles from "./index.module.css";

const Parts = composeRadixComponents(_, styles);

interface Props extends _.TooltipContentProps {
  tooltip: ReactNode;
}

export function Tooltip({ children, tooltip, ...props }: Props) {
  return (
    <Parts.Provider delayDuration={0} disableHoverableContent>
      <Parts.Root>
        <Parts.Trigger asChild>
          <div>{children}</div>
        </Parts.Trigger>

        <Parts.Portal>
          <Parts.Content sideOffset={6} {...props}>
            {tooltip}
            <Parts.Arrow />
          </Parts.Content>
        </Parts.Portal>
      </Parts.Root>
    </Parts.Provider>
  );
}
