import { DotFilledIcon, SunIcon } from "@radix-ui/react-icons";
import { useStrings } from "../../hooks/useStrings";
import { useCallback } from "react";
import { GRAPHICS } from "../../config/graphics";
import type { Graphics } from "../../types/graphics";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";

interface GraphicsMenuProps {
  value: Graphics;
  onValueChange: (value: Graphics) => void;
}

export function GraphicsMenu({ value, onValueChange }: GraphicsMenuProps) {
  const strings = useStrings();

  const handleValueChange = useCallback(
    (value: string) => onValueChange(value as Graphics),
    [onValueChange],
  );

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <IconButton color="gray" variant="soft" highContrast>
          <SunIcon />
        </IconButton>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content side="top">
          <DropdownMenu.Label>
            {strings.tanks.graphics.label}
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={value}
            onValueChange={handleValueChange}
          >
            {GRAPHICS.map((graphics) => (
              <DropdownMenu.RadioItem key={graphics} value={graphics}>
                <DropdownMenu.ItemIndicator>
                  <DotFilledIcon />
                </DropdownMenu.ItemIndicator>

                {strings.tanks.graphics[graphics]}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
