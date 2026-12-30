import { CaretSortIcon, DotFilledIcon } from "@radix-ui/react-icons";
import { useCallback } from "react";
import { GRAPHICS } from "../../config/graphics";
import { useStrings } from "../../hooks/useStrings";
import type { Graphics } from "../../types/graphics";
import { Select } from "../Select";

interface GraphicsSelectProps {
  value: Graphics;
  onValueChange: (value: Graphics) => void;
}

export function GraphicsSelect({ value, onValueChange }: GraphicsSelectProps) {
  const strings = useStrings();

  const handleValueChange = useCallback(
    (value: string) => onValueChange(value as Graphics),
    [onValueChange],
  );

  return (
    <Select.Root value={value} onValueChange={handleValueChange}>
      <Select.Trigger>
        <Select.Value />

        <Select.Icon>
          <CaretSortIcon />
        </Select.Icon>
      </Select.Trigger>

      <Select.Portal>
        <Select.Content>
          <Select.Viewport>
            {GRAPHICS.map((graphics) => (
              <Select.Item key={graphics} value={graphics}>
                <Select.ItemIndicator>
                  <DotFilledIcon />
                </Select.ItemIndicator>

                <Select.ItemText>
                  {strings.tanks.graphics[graphics]}
                </Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
