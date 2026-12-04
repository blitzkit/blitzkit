import type { TankDefinition } from "@blitzkit/protos";
import { useCallback, useState, type ReactNode } from "react";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { Dialog } from "../Dialog";
import { ScrollerCurtains } from "../ScrollerCurtains";
import { TankSearchBar } from "../TankSearchBar";
import { TankSearchFilters } from "../TankSearchFilters";
import { TankSearchResults } from "../TankSearchResults";
import styles from "./index.module.css";

interface TankSearchDialogProps {
  // the trigger, passed to Dialog.Trigger with asChild
  children: ReactNode;
  title?: string;
  description?: string;
  onSelect: (tank: TankDefinition) => void;
  onSelectAll?: (tanks: TankDefinition[]) => void;
}

export function TankSearchDialog({
  children,
  title,
  description,
  onSelect,
  onSelectAll,
}: TankSearchDialogProps) {
  const locale = useLocale();
  const strings = useStrings();
  const [open, setOpen] = useState(false);

  const handleSelect = useCallback(
    (tank: TankDefinition) => {
      onSelect(tank);
      setOpen(false);
    },
    [onSelect],
  );

  const handleSelectAll = useCallback(
    (tanks: TankDefinition[]) => {
      onSelectAll!(tanks);
      setOpen(false);
    },
    [onSelectAll],
  );

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>
                {title ??
                  strings.website.common.tank_search.select_dialog_title}
              </Dialog.Title>

              {description && (
                <Dialog.Description>{description}</Dialog.Description>
              )}
            </Dialog.Header>

            <Dialog.Body>
              <div className={styles.controls}>
                <TankSearchBar locale={locale} onSelect={handleSelect} />

                <div className={styles.filters}>
                  <ScrollerCurtains />
                  <TankSearchFilters locale={locale} />
                </div>
              </div>

              <TankSearchResults
                locale={locale}
                compact
                onSelect={handleSelect}
                onSelectAll={onSelectAll && handleSelectAll}
              />
            </Dialog.Body>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
