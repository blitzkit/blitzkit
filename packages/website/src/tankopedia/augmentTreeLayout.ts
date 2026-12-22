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

export interface AugmentTreeLink {
  from: number;
  to: number;
}

export interface AugmentTreeCell {
  // 1-based grid column (depth) and row
  position: Vector2Tuple;
  // Missing for empty cells that only carry a connector line
  node?: AugmentNode;
  // Line from the cell center to the left. The client always gives it an arrow
  left: AugmentTreeLink[];
  // Line from the cell center to the right
  right: AugmentTreeLink[];
  // Line from the cell center up to the previous row
  top: AugmentTreeLink[];
  topArrow: boolean;
  // Line from the cell center down to the next row
  bottom: AugmentTreeLink[];
  bottomArrow: boolean;
}

export interface AugmentTreeLayout {
  cells: AugmentTreeCell[];
  exit: AugmentTreeLink[];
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
  link: AugmentTreeLink,
];

function emptyCell(column: number, row: number) {
  return {
    position: [column, row],
    left: [],
    right: [],
    top: [],
    topArrow: false,
    bottom: [],
    bottomArrow: false,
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
    to: number,
  ) => {
    for (const { tech_name, vertical_first } of requires) {
      // Nothing to draw from a node the tank doesn't have
      if (!byTechName.has(tech_name)) continue;

      const { id: from, position } = byTechName.get(tech_name)!;

      edges.push([
        position!.y,
        position!.x,
        toRow,
        toColumn,
        vertical_first,
        { from, to },
      ]);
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
    .map(([, , , , , link]) => link)
    .filter(({ to }) => to === AUGMENT_GROUP_ID);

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
    link: AugmentTreeLink,
  ) => {
    const step = from < to ? 1 : -1;

    for (let column = from + step; column !== to; column += step) {
      const cell = cellAt(column, row);

      cell.left.push(link);
      cell.right.push(link);
    }
  };

  const runVertically = (
    column: number,
    from: number,
    to: number,
    link: AugmentTreeLink,
  ) => {
    const step = from < to ? 1 : -1;

    for (let row = from + step; row !== to; row += step) {
      const cell = cellAt(column, row);

      cell.top.push(link);
      cell.bottom.push(link);
    }
  };

  // Where a run turns, joining the vertical and horizontal pieces
  const corner = (
    row: number,
    column: number,
    otherRow: number,
    otherColumn: number,
    link: AugmentTreeLink,
  ) => {
    const cell = cellAt(column, row);

    if (row <= otherRow) cell.bottom.push(link);
    else cell.top.push(link);

    if (column <= otherColumn) cell.right.push(link);
    else cell.left.push(link);
  };

  // Attaches the line to both nodes
  const attach = ([
    fromRow,
    fromColumn,
    toRow,
    toColumn,
    verticalFirst,
    link,
  ]: Edge) => {
    const from = cellAt(fromColumn, fromRow);
    const to = cellAt(toColumn, toRow);

    if (fromColumn === toColumn) {
      if (fromRow < toRow) {
        from.bottom.push(link);
        to.top.push(link);
        to.topArrow = true;
      } else {
        from.top.push(link);
        to.bottom.push(link);
        to.bottomArrow = true;
      }
    } else if (fromRow === toRow) {
      if (toColumn <= fromColumn) {
        from.left.push(link);
        to.right.push(link);
      } else {
        from.right.push(link);
        to.left.push(link);
      }
    } else if (verticalFirst) {
      if (fromRow < toRow) from.bottom.push(link);
      else from.top.push(link);

      if (toColumn <= fromColumn) to.right.push(link);
      else to.left.push(link);
    } else {
      if (fromColumn < toColumn) from.right.push(link);
      else from.left.push(link);

      if (fromRow < toRow) {
        to.top.push(link);
        to.topArrow = true;
      } else {
        to.bottom.push(link);
        to.bottomArrow = true;
      }
    }
  };

  for (const edge of edges) {
    const [fromRow, fromColumn, toRow, toColumn, verticalFirst, link] = edge;

    // The client draws nothing for an edge that starts where it ends
    if (fromRow === toRow && fromColumn === toColumn) continue;

    // Touching ends are left to `attach`
    if (fromRow === toRow) {
      if (fromColumn !== toColumn)
        runHorizontally(fromRow, fromColumn, toColumn, link);
    } else if (fromColumn === toColumn) {
      runVertically(fromColumn, fromRow, toRow, link);
    } else if (verticalFirst) {
      // Down the source column, then along the target row
      runVertically(fromColumn, fromRow, toRow, link);
      corner(toRow, fromColumn, fromRow, toColumn, link);
      runHorizontally(toRow, fromColumn, toColumn, link);
    } else {
      // Along the source row, then down the target column
      runHorizontally(fromRow, fromColumn, toColumn, link);
      corner(fromRow, toColumn, toRow, fromColumn, link);
      runVertically(toColumn, fromRow, toRow, link);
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
