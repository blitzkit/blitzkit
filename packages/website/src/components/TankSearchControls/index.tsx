import type { TankDefinition } from "@blitzkit/protos";
import type { LocaleAcceptorProps } from "../../hooks/useLocale";
import { StickyControls, type StickyControlsSurface } from "../StickyControls";
import { TankSearchBar } from "../TankSearchBar";
import { TankSearchFilters } from "../TankSearchFilters";

interface TankSearchControlsProps extends LocaleAcceptorProps {
  surface: StickyControlsSurface;
  onSelect?: (tank: TankDefinition) => void;
}

export function TankSearchControls({
  locale,
  surface,
  onSelect,
}: TankSearchControlsProps) {
  return (
    <StickyControls surface={surface}>
      <TankSearchBar locale={locale} onSelect={onSelect} />

      <TankSearchFilters locale={locale} />
    </StickyControls>
  );
}
