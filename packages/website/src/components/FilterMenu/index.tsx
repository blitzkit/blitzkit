import { CaretDownIcon, TrashIcon } from "@radix-ui/react-icons";
import { useCallback, type MouseEvent, type ReactNode } from "react";
import { useStrings } from "../../hooks/useStrings";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";

interface FilterMenuProps {
  trigger: ReactNode;
  // How many of its options are selected; none means the filter is off
  count: number;
  onClear: () => void;
  children: ReactNode;
}

export function FilterMenu({
  trigger,
  count,
  onClear,
  children,
}: FilterMenuProps) {
  const strings = useStrings();
  const active = count > 0;

  // Stays open, like toggling an option
  const clear = useCallback(
    (event: MouseEvent) => {
      event.preventDefault();
      onClear();
    },
    [onClear],
  );

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button color="gray" variant={active ? "solid" : "soft"} highContrast>
          {trigger}
          <DropdownMenu.Count count={count} />
          <CaretDownIcon />
        </Button>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content sheet={false}>
          {children}

          <DropdownMenu.Separator />

          <DropdownMenu.Item data-accent="red" onClick={clear}>
            {strings.website.common.tank_search.clear}
            <TrashIcon />
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
