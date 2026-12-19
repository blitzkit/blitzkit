import { TrashIcon } from "@radix-ui/react-icons";
import type { ReactNode } from "react";
import { IconButton } from "../IconButton";
import { ScrollerCurtains } from "../ScrollerCurtains";
import styles from "./index.module.css";

interface FilterBarProps {
  onReset: () => void;
  children: ReactNode;
}

export function FilterBar({ onReset, children }: FilterBarProps) {
  return (
    <div className={styles.scroller}>
      <ScrollerCurtains />

      <div className={styles.filters}>
        <IconButton color="red" variant="solid" onClick={onReset}>
          <TrashIcon />
        </IconButton>

        {children}
      </div>
    </div>
  );
}
