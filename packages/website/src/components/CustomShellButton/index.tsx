import { useCallback } from "react";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import { startCustomShell } from "../../tankopedia/startCustomShell";
import { ShellSelectorButton } from "../ShellSelectorButton";

export function CustomShellButton() {
  const strings = useStrings();
  const selected = Tankopedia.use((state) => state.customShell !== undefined);

  const handleClick = useCallback(() => {
    if (!selected) startCustomShell();
  }, [selected]);

  return (
    <ShellSelectorButton
      name={strings.tanks.custom_shell.title}
      icon="/assets/images/icons/custom-shell.png"
      selected={selected}
      onClick={handleClick}
    />
  );
}
