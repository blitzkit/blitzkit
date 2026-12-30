import type { GunDefinition } from "@blitzkit/protos";
import { useStrings } from "../../hooks/useStrings";
import { LoadoutSection } from "../LoadoutSection";
import { ShellSelector } from "../ShellSelector";

interface LoadoutShellsProps {
  gun: GunDefinition;
  selected: number;
  onSelect: (id: number) => void;
}

export function LoadoutShells({ gun, selected, onSelect }: LoadoutShellsProps) {
  const strings = useStrings();

  return (
    <LoadoutSection title={strings.tanks.loadout.shells}>
      <ShellSelector gun={gun} selected={selected} onSelect={onSelect} />
    </LoadoutSection>
  );
}
