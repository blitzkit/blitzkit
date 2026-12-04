import locales from "@blitzkit/i18n/locales.json";
import type { TankDefinition } from "@blitzkit/protos";
import { ExternalLinkIcon, LoopIcon, TrashIcon } from "@radix-ui/react-icons";
import { useCallback } from "react";
import { tankToCompareMember } from "../../core/blitzkit/tankToCompareMember";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { CompareEphemeral } from "../../stores/compareEphemeral";
import { IconButton } from "../IconButton";
import { TankSearchDialog } from "../TankSearchDialog";
import styles from "./index.module.css";

interface CompareTankControlProps {
  index: number;
  slug: string;
}

export function CompareTankControl({ index, slug }: CompareTankControlProps) {
  const locale = useLocale();
  const strings = useStrings();

  const handleRemove = useCallback(() => {
    CompareEphemeral.mutate((draft) => {
      draft.members.splice(index, 1);
      draft.sorting.by = null;
    });
  }, [index]);

  const handleSwap = useCallback(
    (tank: TankDefinition) => {
      CompareEphemeral.mutate((draft) => {
        draft.members[index] = tankToCompareMember(tank);
        draft.sorting.by = null;
      });
    },
    [index],
  );

  return (
    <div className={styles.controls}>
      <IconButton variant="ghost" size="minor" onClick={handleRemove}>
        <TrashIcon />
      </IconButton>

      <TankSearchDialog
        title={strings.compare.swap_dialog.title}
        description={strings.compare.swap_dialog.description}
        onSelect={handleSwap}
      >
        <IconButton variant="ghost" size="minor">
          <LoopIcon />
        </IconButton>
      </TankSearchDialog>

      <IconButton
        variant="ghost"
        size="minor"
        onClick={() => {
          const prefix = locale === locales.default ? "" : `/${locale}`;
          window.open(`${prefix}/tanks/${slug}`, "_blank");
        }}
      >
        <ExternalLinkIcon />
      </IconButton>
    </div>
  );
}
