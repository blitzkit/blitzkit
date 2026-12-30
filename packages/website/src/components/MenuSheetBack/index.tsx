import { ChevronLeftIcon } from "@radix-ui/react-icons";
import { useCallback, type ComponentType, type ReactNode } from "react";

interface ItemProps {
  children?: ReactNode;
  onSelect?: (event: Event) => void;
}

interface MenuSheetBackProps {
  children: ReactNode;
  Item: ComponentType<ItemProps>;
  styles: CSSModuleClasses;
  onBack: () => void;
}

// Heads a submenu that took over its parent's sheet, leading back to it
export function MenuSheetBack({
  children,
  Item,
  styles,
  onBack,
}: MenuSheetBackProps) {
  const handleSelect = useCallback(
    (event: Event) => {
      // Selecting would close every level
      event.preventDefault();
      onBack();
    },
    [onBack],
  );

  return (
    <div className={styles.back}>
      <Item onSelect={handleSelect}>
        <span className={styles.ItemIndicator}>
          <ChevronLeftIcon />
        </span>
        {children}
      </Item>
    </div>
  );
}
