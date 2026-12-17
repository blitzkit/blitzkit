import { DotFilledIcon, SunIcon } from "@radix-ui/react-icons";
import { useStrings } from "../../hooks/useStrings";
import { useCallback } from "react";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import {
  TANKOPEDIA_GRAPHICS,
  TankopediaGraphics,
} from "../../stores/tankopediaPersistent/constants";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";

export function TankopediaGraphicsMenu() {
  const strings = useStrings();
  const graphics = TankopediaPersistent.use((state) => state.graphics);

  const changeGraphics = useCallback((value: string) => {
    TankopediaPersistent.mutate((draft) => {
      draft.graphics = value as TankopediaGraphics;
    });
  }, []);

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
            value={graphics}
            onValueChange={changeGraphics}
          >
            {TANKOPEDIA_GRAPHICS.map((value) => (
              <DropdownMenu.RadioItem key={value} value={value}>
                <DropdownMenu.ItemIndicator>
                  <DotFilledIcon />
                </DropdownMenu.ItemIndicator>

                {strings.tanks.graphics[value]}
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
