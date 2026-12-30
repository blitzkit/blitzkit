import { CheckIcon, EyeOpenIcon } from "@radix-ui/react-icons";
import { useCallback } from "react";
import { useStrings } from "../../hooks/useStrings";
import { Maps } from "../../stores/maps";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";
import { Tooltip } from "../Tooltip";

export function MapSandboxViewMenu() {
  const strings = useStrings();

  const fog = Maps.use((state) => state.fog);

  const handleFog = useCallback((event: Event) => {
    event.preventDefault();

    Maps.mutate((draft) => {
      draft.fog = !draft.fog;
    });
  }, []);

  return (
    <DropdownMenu.Root modal={false}>
      <Tooltip side="top" tooltip={strings.maps.view_menu}>
        <DropdownMenu.Trigger asChild>
          <IconButton color="gray" variant="soft" highContrast>
            <EyeOpenIcon />
          </IconButton>
        </DropdownMenu.Trigger>
      </Tooltip>

      <DropdownMenu.Portal>
        <DropdownMenu.Content side="top">
          <DropdownMenu.CheckboxItem checked={fog} onSelect={handleFog}>
            <DropdownMenu.ItemIndicator>
              <CheckIcon />
            </DropdownMenu.ItemIndicator>

            {strings.maps.show_fog}
          </DropdownMenu.CheckboxItem>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
