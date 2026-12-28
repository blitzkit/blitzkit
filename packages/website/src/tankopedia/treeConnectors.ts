import type { Vector2Tuple } from "three";
import type { CellGrid } from "./cellGrid";

/**
 * Follows how the game routes the connectors of its tank tree, which the
 * modules screen shares.
 *
 * Connectors are pieces drawn per cell instead of one line per edge. Depth is
 * the column: an edge leaves its parent, runs along a bus in the gap between
 * the two columns, and enters the child. Every edge spans one column, or none
 * when a cell leads to another in its own column.
 */

// Same bits as the client's `linesMask`. The bus is split where the entries
// meet it, so a line only runs as far as the entry it leads to
export enum TreeLine {
  BusTop = 0b0000000000000000001,
  BusUpper = 0b0000000000000000010,
  BusLower = 0b0000000000000000100,
  BusBottom = 0b0000000000000001000,

  ExitBusTop = 0b0000000000000010000,
  ExitBusBottom = 0b0000000000000100000,

  EntryUpper = 0b0000000000001000000,
  Entry = 0b0000000000010000000,
  EntryLower = 0b0000000000100000000,
  Exit = 0b0000000001000000000,

  Top = 0b0000000010000000000,
  Bottom = 0b0000000100000000000,

  // TODO: port the arrowheads, which the website leaves out of every tree
  TopArrow = 0b0000001000000000000,
  BottomArrow = 0b0000010000000000000,

  // Not the client's, which draws square corners and so never tells where a
  // line turns from where it goes straight
  BusThrough = 0b0000100000000000000,
  ExitStraight = 0b0001000000000000000,
  EntryStraight = 0b0010000000000000000,
  EntryFromTop = 0b0100000000000000000,
  EntryFromBottom = 0b1000000000000000000,
}

export interface ConnectorCell {
  // 1-based grid column (depth) and row
  position: Vector2Tuple;
  // Bits of `TreeLine`
  lines: number;
}

const FULL_BUS =
  TreeLine.BusTop |
  TreeLine.BusUpper |
  TreeLine.BusLower |
  TreeLine.BusBottom |
  TreeLine.BusThrough;

export function connectCells<Cell extends ConnectorCell>(
  { cellAt }: CellGrid<Cell>,
  [parentColumn, parentRow]: Vector2Tuple,
  [childColumn, childRow]: Vector2Tuple,
  // In the client, lines from above and below then enter at their own heights.
  // The website still draws them meeting in the center, so curves join the
  // straight line instead of running beside it
  hasSeveralParents = false,
) {
  const parent = cellAt(parentColumn, parentRow);
  const child = cellAt(childColumn, childRow);
  const isBelow = childRow > parentRow;

  if (parentColumn === childColumn) {
    if (isBelow) {
      parent.lines |= TreeLine.Bottom;
      child.lines |= TreeLine.Top | TreeLine.TopArrow;
    } else {
      parent.lines |= TreeLine.Top;
      child.lines |= TreeLine.Bottom | TreeLine.BottomArrow;
    }

    return;
  }

  parent.lines |= TreeLine.Exit;

  if (parentRow === childRow) {
    parent.lines |= TreeLine.ExitStraight;
    child.lines |= TreeLine.Entry | TreeLine.EntryStraight;

    return;
  }

  if (isBelow) {
    parent.lines |= TreeLine.ExitBusBottom;
    child.lines |= TreeLine.EntryFromTop;
    child.lines |= hasSeveralParents
      ? TreeLine.BusTop | TreeLine.EntryUpper
      : TreeLine.BusTop | TreeLine.BusUpper | TreeLine.Entry;
  } else {
    parent.lines |= TreeLine.ExitBusTop;
    child.lines |= TreeLine.EntryFromBottom;
    child.lines |= hasSeveralParents
      ? TreeLine.BusBottom | TreeLine.EntryLower
      : TreeLine.BusBottom | TreeLine.BusLower | TreeLine.Entry;
  }

  const bottom = Math.max(parentRow, childRow);

  for (let row = Math.min(parentRow, childRow) + 1; row < bottom; row++) {
    cellAt(childColumn, row).lines |= FULL_BUS;
  }
}
