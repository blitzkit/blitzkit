import { TreeLine } from "../../tankopedia/treeConnectors";
import { classNames } from "../../ui/classNames";
import styles from "./index.module.css";

interface TreeConnectorsProps {
  // Bits of `TreeLine`
  lines: number;
  className?: string;
}

// One cell's connector lines. The tree around it sets `--depth-gap` and
// `--sibling-gap`, and the cell has to be positioned. Depth follows the writing
// mode: left to right normally, top to bottom in the vertical ones
export function TreeConnectors({ lines, className }: TreeConnectorsProps) {
  if (lines === 0) return null;

  return (
    <div className={classNames(styles.connectors, className)}>
      {(lines & TreeLine.BusThrough) !== 0 && <span className={styles.bus} />}

      {(lines & TreeLine.ExitStraight) !== 0 && (
        <span className={styles.exit} />
      )}
      {(lines & TreeLine.ExitBusTop) !== 0 && (
        <span className={styles["exit-top"]} />
      )}
      {(lines & TreeLine.ExitBusBottom) !== 0 && (
        <span className={styles["exit-bottom"]} />
      )}

      {(lines & TreeLine.EntryStraight) !== 0 && (
        <span className={styles.entry} />
      )}
      {(lines & TreeLine.EntryFromTop) !== 0 && (
        <span className={styles["entry-top"]} />
      )}
      {(lines & TreeLine.EntryFromBottom) !== 0 && (
        <span className={styles["entry-bottom"]} />
      )}

      {(lines & TreeLine.Top) !== 0 && <span className={styles.top} />}
      {(lines & TreeLine.Bottom) !== 0 && <span className={styles.bottom} />}
    </div>
  );
}
