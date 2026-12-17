import type { TankDefinition } from "@blitzkit/protos";
import { PlusIcon, TrashIcon } from "@radix-ui/react-icons";
import { useCallback, useMemo } from "react";
import { tankToCompareMember } from "../../core/blitzkit/tankToCompareMember";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { CompareEphemeral, syncShellSlot } from "../../stores/compareEphemeral";
import {
  ComparePersistent,
  type DeltaMode,
} from "../../stores/comparePersistent";
import { resolveTankModules } from "../../tankopedia/resolveTankModules";
import { Button } from "../Button";
import { Checkbox } from "../Checkbox";
import { SegmentedControl } from "../SegmentedControl";
import { TankSearchDialog } from "../TankSearchDialog";
import styles from "./index.module.css";

export const CompareControls = withErrorWrapper(withLocale(Content));

function Content() {
  const strings = useStrings();
  const deltaMode = ComparePersistent.use((state) => state.deltaMode);
  const syncShells = CompareEphemeral.use((state) => state.syncShells);

  const handleAdd = useCallback((tank: TankDefinition) => {
    CompareEphemeral.mutate((draft) => {
      draft.members.push(tankToCompareMember(tank));
      draft.sorting.by = null;
    });
  }, []);

  const handleAddAll = useCallback((tanks: TankDefinition[]) => {
    CompareEphemeral.mutate((draft) => {
      draft.members.push(...tanks.map(tankToCompareMember));
      draft.sorting.by = null;
    });
  }, []);

  const deltaOptions = useMemo<{ value: DeltaMode; label: string }[]>(
    () => [
      { value: "none", label: strings.compare.deltas.none },
      { value: "percentage", label: strings.compare.deltas.percentage },
      { value: "absolute", label: strings.compare.deltas.absolute },
    ],
    [strings],
  );

  return (
    <div className={styles.controls}>
      <div className={styles.group}>
        <TankSearchDialog
          title={strings.compare.add.title}
          description={strings.compare.add.description}
          onSelect={handleAdd}
          onSelectAll={handleAddAll}
        >
          <Button variant="soft">
            <PlusIcon />
            {strings.compare.add.button}
          </Button>
        </TankSearchDialog>

        <Button
          variant="soft"
          color="red"
          onClick={() => {
            CompareEphemeral.mutate((draft) => {
              draft.members = [];
              draft.sorting.by = null;
            });
          }}
        >
          <TrashIcon />
          {strings.compare.clear}
        </Button>
      </div>

      <SegmentedControl
        options={deltaOptions}
        value={deltaMode}
        onValueChange={(value) => {
          ComparePersistent.mutate((draft) => {
            draft.deltaMode = value as DeltaMode;
          });
        }}
      />

      <Checkbox
        checked={syncShells}
        onCheckedChange={(checked) => {
          CompareEphemeral.mutate((draft) => {
            draft.syncShells = checked;

            if (!checked || draft.members.length === 0) return;

            const [first] = draft.members;
            const { gun, shell } = resolveTankModules(first.state);

            syncShellSlot(
              draft.members,
              gun.shells.findIndex(({ id }) => id === shell.id),
            );
          });
        }}
      >
        {strings.compare.sync_shells}
      </Checkbox>
    </div>
  );
}
