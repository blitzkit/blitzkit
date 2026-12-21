import { TrashIcon } from "@radix-ui/react-icons";
import type { ReactNode } from "react";
import { ScrollerOrientation } from "../../hooks/useScrollerCurtains";
import { IconButton } from "../IconButton";
import { ScrollArea } from "../ScrollArea";
import styles from "./index.module.css";

interface FilterBarProps {
  onReset: () => void;
  children: ReactNode;
}

export function FilterBar({ onReset, children }: FilterBarProps) {
  return (
    <ScrollArea scrollbars={ScrollerOrientation.Horizontal} hideScrollbars>
      <div className={styles.filters}>
        <IconButton color="red" variant="solid" onClick={onReset}>
          <TrashIcon />
        </IconButton>

        {children}
      </div>
    </ScrollArea>
  );
}
