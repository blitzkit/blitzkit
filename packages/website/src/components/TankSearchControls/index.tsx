import type { TankDefinition } from "@blitzkit/protos";
import type { LocaleAcceptorProps } from "../../hooks/useLocale";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { TankSearchBar } from "../TankSearchBar";
import { TankSearchFilters } from "../TankSearchFilters";
import styles from "./index.module.css";

export enum TankSearchControlsSurface {
  Page = "page",
  Dialog = "dialog",
}

interface TankSearchControlsProps extends LocaleAcceptorProps {
  // Which surface it sticks within, deciding its offset and background
  surface: TankSearchControlsSurface;
  onSelect?: (tank: TankDefinition) => void;
}

// The search bar and filters, stuck flush to the top while the results scroll
export function TankSearchControls({
  locale,
  surface,
  onSelect,
}: TankSearchControlsProps) {
  return (
    <div className={styles.controls} data-surface={surface}>
      <TankSearchBar locale={locale} onSelect={onSelect} />

      <div className={styles.filters}>
        <ScrollerCurtains />
        <TankSearchFilters locale={locale} />
      </div>
    </div>
  );
}
