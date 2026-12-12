import { CheckIcon } from "@radix-ui/react-icons";
import { useCallback, type ComponentProps, type MouseEvent } from "react";
import { DropdownMenu } from "../DropdownMenu";

interface FilterMenuOptionProps<Value> extends Omit<
  ComponentProps<typeof DropdownMenu.CheckboxItem>,
  "onClick" | "onToggle" | "value"
> {
  value: Value;
  onToggle: (value: Value) => void;
}

// A checkbox item that keeps the menu open, so several can be toggled at once
export function FilterMenuOption<Value>({
  value,
  onToggle,
  children,
  ...props
}: FilterMenuOptionProps<Value>) {
  const toggle = useCallback(
    (event: MouseEvent) => {
      event.preventDefault();
      onToggle(value);
    },
    [onToggle, value],
  );

  return (
    <DropdownMenu.CheckboxItem {...props} onClick={toggle}>
      <DropdownMenu.ItemIndicator>
        <CheckIcon />
      </DropdownMenu.ItemIndicator>

      {children}
    </DropdownMenu.CheckboxItem>
  );
}
