import type {
  AugmentNode,
  AugmentProgression,
  AugmentRequirement,
} from "@blitzkit/protos";
import { maxBy } from "lodash-es";
import type { Vector2Tuple } from "three";
import { AUGMENT_GROUP_ID } from "./augments";
import { CellGrid } from "./cellGrid";

/**
 * Follows how the game routes the connectors of its augment tree.
 *
 * Every node is placed by hand on a shared grid and the connectors are
 * per-cell flags, same as the modules screen. Each requirement becomes an
 * edge that is routed along one row and one column, never diagonally. The
 * final group sits past the last node, so its own cell only gathers the lines
 * that lead there.
 */

// Lines are lists of the ids of the nodes they lead to
export interface AugmentTreeCell {
  // 1-based grid column (depth) and row
  position: Vector2Tuple;
  // Missing for empty cells that only carry a connector line
  node?: AugmentNode;
  // Line from the cell center to the left
  left: number[];
  // Line from the cell center to the right
  right: number[];
  // Line from the cell center up to the previous row
  top: number[];
  // Line from the cell center down to the next row
  bottom: number[];
}

export interface AugmentTreeLayout {
  cells: AugmentTreeCell[];
  exit: number[];
  // Up to the last node. The lines can take one more to gather
  columns: number;
  rows: number;
}

// Source row and column, then target row and column
type Edge = readonly [
  fromRow: number,
  fromColumn: number,
  toRow: number,
  toColumn: number,
  verticalFirst: boolean,
  target: number,
];

function emptyCell(column: number, row: number) {
  return {
    position: [column, row],
    left: [],
    right: [],
    top: [],
    bottom: [],
  } satisfies AugmentTreeCell;
}

export function layoutAugmentTree({ nodes, group }: AugmentProgression) {
  // Only placed nodes can have a line drawn from them
  const byTechName = new Map(
    nodes
      .filter((node) => node.position !== undefined)
      .map((node) => [node.tech_name, node]),
  );
  const edges: Edge[] = [];

  const connect = (
    requires: AugmentRequirement[],
    toRow: number,
    toColumn: number,
    target: number,
  ) => {
    for (const { tech_name, vertical_first } of requires) {
      // Nothing to draw from a node the tank doesn't have
      if (!byTechName.has(tech_name)) continue;

      const from = byTechName.get(tech_name)!.position!;

      edges.push([from.y, from.x, toRow, toColumn, vertical_first, target]);
    }
  };

  for (const node of nodes) {
    if (node.position === undefined) continue;

    connect(node.requires, node.position.y, node.position.x, node.id);
  }

  if (group !== undefined) {
    connect(
      group.requires,
      group.position!.y,
      group.position!.x,
      AUGMENT_GROUP_ID,
    );
  }

  const exit = edges
    .map(([, , , , , target]) => target)
    .filter((target) => target === AUGMENT_GROUP_ID);

  const grid = new CellGrid<AugmentTreeCell>(emptyCell);
  const { cellAt } = grid;

  for (const node of nodes) {
    if (node.position !== undefined) {
      cellAt(node.position.x, node.position.y).node = node;
    }
  }

  if (group !== undefined) {
    cellAt(group.position!.x, group.position!.y).right.push(...exit);
  }

  // Cells strictly between two ends, which stay untouched here
  const runHorizontally = (
    row: number,
    from: number,
    to: number,
    target: number,
  ) => {
    const step = from < to ? 1 : -1;

    for (let column = from + step; column !== to; column += step) {
      const cell = cellAt(column, row);

      cell.left.push(target);
      cell.right.push(target);
    }
  };

  const runVertically = (
    column: number,
    from: number,
    to: number,
    target: number,
  ) => {
    const step = from < to ? 1 : -1;

    for (let row = from + step; row !== to; row += step) {
      const cell = cellAt(column, row);

      cell.top.push(target);
      cell.bottom.push(target);
    }
  };

  // Where a run turns, joining the vertical and horizontal pieces
  const corner = (
    row: number,
    column: number,
    otherRow: number,
    otherColumn: number,
    target: number,
  ) => {
    const cell = cellAt(column, row);

    if (row <= otherRow) cell.bottom.push(target);
    else cell.top.push(target);

    if (column <= otherColumn) cell.right.push(target);
    else cell.left.push(target);
  };

  // Attaches the line to both nodes
  const attach = ([
    fromRow,
    fromColumn,
    toRow,
    toColumn,
    verticalFirst,
    target,
  ]: Edge) => {
    const from = cellAt(fromColumn, fromRow);
    const to = cellAt(toColumn, toRow);

    if (fromColumn === toColumn) {
      if (fromRow < toRow) {
        from.bottom.push(target);
        to.top.push(target);
      } else {
        from.top.push(target);
        to.bottom.push(target);
      }
    } else if (fromRow === toRow) {
      if (toColumn <= fromColumn) {
        from.left.push(target);
        to.right.push(target);
      } else {
        from.right.push(target);
        to.left.push(target);
      }
    } else if (verticalFirst) {
      if (fromRow < toRow) from.bottom.push(target);
      else from.top.push(target);

      if (toColumn <= fromColumn) to.right.push(target);
      else to.left.push(target);
    } else {
      if (fromColumn < toColumn) from.right.push(target);
      else from.left.push(target);

      if (fromRow < toRow) to.top.push(target);
      else to.bottom.push(target);
    }
  };

  for (const edge of edges) {
    const [fromRow, fromColumn, toRow, toColumn, verticalFirst, target] = edge;

    // The client draws nothing for an edge that starts where it ends
    if (fromRow === toRow && fromColumn === toColumn) continue;

    // Touching ends are left to `attach`
    if (fromRow === toRow) {
      runHorizontally(fromRow, fromColumn, toColumn, target);
    } else if (fromColumn === toColumn) {
      runVertically(fromColumn, fromRow, toRow, target);
    } else if (verticalFirst) {
      // Down the source column, then along the target row
      runVertically(fromColumn, fromRow, toRow, target);
      corner(toRow, fromColumn, fromRow, toColumn, target);
      runHorizontally(toRow, fromColumn, toColumn, target);
    } else {
      // Along the source row, then down the target column
      runHorizontally(fromRow, fromColumn, toColumn, target);
      corner(fromRow, toColumn, toRow, fromColumn, target);
      runVertically(toColumn, fromRow, toRow, target);
    }

    attach(edge);
  }

  return {
    cells: grid.cells(),
    exit,
    columns: maxBy(nodes, ({ position }) => position?.x)!.position!.x,
    rows: grid.rows,
  } satisfies AugmentTreeLayout;
}
