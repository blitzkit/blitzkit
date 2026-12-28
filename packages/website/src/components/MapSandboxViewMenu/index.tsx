import {
  CheckIcon,
  EyeOpenIcon,
  ResetIcon,
  ViewVerticalIcon,
} from "@radix-ui/react-icons";
import { useCallback } from "react";
import { MapViewPreset, viewPresetEvent } from "../../core/maps/viewPreset";
import { useStrings } from "../../hooks/useStrings";
import { Maps } from "../../stores/maps";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";
import { Tooltip } from "../Tooltip";

export function MapSandboxViewMenu() {
  const strings = useStrings();

  const gizmo = Maps.use((state) => state.gizmo);
  const fog = Maps.use((state) => state.fog);

  const handleGizmo = useCallback((event: Event) => {
    event.preventDefault();

    Maps.mutate((draft) => {
      draft.gizmo = !draft.gizmo;
    });
  }, []);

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
          <DropdownMenu.Item
            onClick={() => viewPresetEvent.emit(MapViewPreset.Reset)}
          >
            {strings.maps.reset_view}
            <ResetIcon />
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onClick={() => viewPresetEvent.emit(MapViewPreset.TopDown)}
          >
            {strings.maps.top_down_view}
            <ViewVerticalIcon />
          </DropdownMenu.Item>

          <DropdownMenu.Separator />

          <DropdownMenu.CheckboxItem checked={gizmo} onSelect={handleGizmo}>
            <DropdownMenu.ItemIndicator>
              <CheckIcon />
            </DropdownMenu.ItemIndicator>

            {strings.maps.show_gizmo}
          </DropdownMenu.CheckboxItem>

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
