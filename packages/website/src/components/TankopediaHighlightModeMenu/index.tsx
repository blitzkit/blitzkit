import { CheckIcon, DotFilledIcon } from "@radix-ui/react-icons";
import { useCallback, type ReactNode } from "react";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import {
  TankopediaPersistent,
  type TankopediaPersistent as TankopediaPersistentState,
} from "../../stores/tankopediaPersistent";
import {
  TANKOPEDIA_HIGHLIGHT_MODES,
  TankopediaDisplay,
  TankopediaHighlightMode,
} from "../../stores/tankopediaPersistent/constants";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";
import { TankopediaHighlightModeSwatch } from "../TankopediaHighlightModeSwatch";

export function TankopediaHighlightModeMenu() {
  const strings = useStrings();
  const isDynamicArmorDisplay = Tankopedia.use(
    (state) =>
      state.loaders.display.requested === TankopediaDisplay.DynamicArmor,
  );
  const highlightMode = TankopediaPersistent.use(
    (state) => state.highlightMode,
  );

  const invertedHighlight = TankopediaPersistent.use(
    (state) => state.invertedHighlight,
  );

  const changeHighlightMode = useCallback((value: string) => {
    TankopediaPersistent.mutate((draft) => {
      draft.highlightMode = value as TankopediaHighlightMode;
    });
  }, []);

  if (!isDynamicArmorDisplay) return null;

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <IconButton color="gray" variant="soft" highContrast>
          <TankopediaHighlightModeSwatch
            mode={highlightMode}
            inverted={invertedHighlight}
          />
        </IconButton>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content side="top">
          <DropdownMenu.Label>
            {strings.tanks.highlight_mode.label}
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            value={highlightMode}
            onValueChange={changeHighlightMode}
          >
            {TANKOPEDIA_HIGHLIGHT_MODES.map((value) => (
              <DropdownMenu.RadioItem key={value} value={value}>
                <DropdownMenu.ItemIndicator>
                  <DotFilledIcon />
                </DropdownMenu.ItemIndicator>

                {strings.tanks.highlight_mode[value]}
                <TankopediaHighlightModeSwatch
                  mode={value}
                  inverted={invertedHighlight}
                />
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>

          <DropdownMenu.Separator />

          <PersistentCheckboxItem field="invertedHighlight">
            {strings.tanks.highlight_mode.inverted}
          </PersistentCheckboxItem>

          <DropdownMenu.Separator />

          <PersistentCheckboxItem field="hideTankModelUnderArmor">
            {strings.settings.hide_tank_under_armor}
          </PersistentCheckboxItem>
          <PersistentCheckboxItem field="wireframe">
            {strings.settings.wireframe_armor}
          </PersistentCheckboxItem>
          <PersistentCheckboxItem field="opaque">
            {strings.settings.opaque_armor}
          </PersistentCheckboxItem>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

type BooleanField = {
  [
    Key in keyof TankopediaPersistentState
  ]: TankopediaPersistentState[Key] extends boolean ? Key : never;
}[keyof TankopediaPersistentState];

interface PersistentCheckboxItemProps {
  field: BooleanField;
  children: ReactNode;
}

function PersistentCheckboxItem({
  field,
  children,
}: PersistentCheckboxItemProps) {
  const checked = TankopediaPersistent.use((state) => state[field]);

  const change = useCallback(
    (checked: boolean) => {
      TankopediaPersistent.mutate((draft) => {
        draft[field] = checked;
      });
    },
    [field],
  );

  return (
    <DropdownMenu.CheckboxItem checked={checked} onCheckedChange={change}>
      <DropdownMenu.ItemIndicator>
        <CheckIcon />
      </DropdownMenu.ItemIndicator>

      {children}
    </DropdownMenu.CheckboxItem>
  );
}
