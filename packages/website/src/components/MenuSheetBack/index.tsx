import { ChevronLeftIcon } from "@radix-ui/react-icons";
import { useCallback, type ComponentType, type ReactNode } from "react";
import styles from "./index.module.css";

interface ItemProps {
  className?: string;
  children?: ReactNode;
  onSelect?: (event: Event) => void;
}

interface MenuSheetBackProps {
  children: ReactNode;
  Item: ComponentType<ItemProps>;
  onBack: () => void;
}

// Heads a submenu that took over its parent's sheet, leading back to it
export function MenuSheetBack({ children, Item, onBack }: MenuSheetBackProps) {
  const handleSelect = useCallback(
    (event: Event) => {
      // Selecting would close every level
      event.preventDefault();
      onBack();
    },
    [onBack],
  );

  return (
    <Item className={styles.back} onSelect={handleSelect}>
      <ChevronLeftIcon className={styles.icon} />
      {children}
    </Item>
  );
}
