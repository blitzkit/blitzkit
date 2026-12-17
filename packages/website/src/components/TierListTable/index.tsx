import { PlusIcon } from "@radix-ui/react-icons";
import {
  TIER_LIST_INSERTION_MARKER,
  TIER_LIST_TABLE,
} from "../../config/tierList";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { createTierListRow, TierList } from "../../stores/tierList";
import { Button } from "../Button";
import { InsertionMarker } from "../InsertionMarker";
import { Table } from "../Table";
import { TierListRow } from "../TierListRow";
import styles from "./index.module.css";

export const TierListTable = withErrorWrapper(withLocale(Content));

function Content() {
  const strings = useStrings();
  const rows = TierList.useDeferred(
    (state) => state.rows,
    TierList.initial.rows,
  );

  return (
    <>
      <Table.Root className={styles.table}>
        <Table.Body ref={TIER_LIST_TABLE} className={styles.body}>
          {rows.map((row, index) => (
            <TierListRow key={index} index={index} row={row} />
          ))}

          <Table.Row>
            <Table.Cell colSpan={2} className={styles.add}>
              <Button
                variant="ghost"
                className={styles.button}
                onClick={() => {
                  TierList.mutate((draft) => {
                    draft.rows.push(createTierListRow(draft.rows.length));
                  });
                }}
              >
                <PlusIcon />
                {strings.tier_list.add}
              </Button>
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>

      <InsertionMarker ref={TIER_LIST_INSERTION_MARKER} />
    </>
  );
}
