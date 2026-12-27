import {
  ModuleType,
  type ModulePosition,
  type TankDefinition,
  type Unlock,
} from "@blitzkit/protos";
import type { Vector2Tuple } from "three";
import { CellGrid } from "./cellGrid";
import { connectCells, TreeLine, type ConnectorCell } from "./treeConnectors";

/**
 * Follows how the game lays out its modules screen: automatic placement and
 * the arrows.
 *
 * Every node lives on one shared grid: depth is the column, and leaves take
 * consecutive rows with each parent centered over its children. Connectors are
 * per-cell flags rather than a nested tree.
 */

// The client sorts siblings by this order: guns, turrets, engines, tracks, tanks
const moduleTypeOrder = [
  ModuleType.MODULE_TYPE_GUN,
  ModuleType.MODULE_TYPE_TURRET,
  ModuleType.MODULE_TYPE_ENGINE,
  ModuleType.MODULE_TYPE_TRACKS,
  ModuleType.MODULE_TYPE_VEHICLE,
];
const moduleTypeRank = new Map(
  moduleTypeOrder.map((type, index) => [type, index]),
);

export interface ModuleTreeCell extends ConnectorCell {
  // Missing for empty cells that only carry a connector line
  unlock?: Unlock;
}

interface Branch {
  unlock: Unlock;
  key: string;
  children: Branch[];
  // Rows this branch spans
  leaves: number;
}

interface Placement {
  unlock: Unlock;
  position: Vector2Tuple;
}

function key(unlock: Unlock) {
  return `${unlock.type}:${unlock.id}`;
}

function emptyCell(column: number, row: number) {
  return { position: [column, row], lines: 0 } satisfies ModuleTreeCell;
}

export function stockModule(type: ModuleType, id: number) {
  return { id, type, cost: { type: "xp", value: 0 } } satisfies Unlock;
}

// the WarDuck never had a tech tree, it just kinda gave you a gun on load
export function hasGunVariants(tank: TankDefinition) {
  if (
    tank.module_positions.length !== 0 ||
    tank.turrets.length !== 1 ||
    tank.engines.length !== 1 ||
    tank.tracks.length !== 1
  ) {
    return false;
  }

  const [turret] = tank.turrets;

  return (
    turret.guns.length > 1 &&
    [turret, tank.engines[0], tank.tracks[0], ...turret.guns].every(
      (module) => module.unlocks.length === 0,
    )
  );
}

export function layoutGunVariants(tank: TankDefinition) {
  const [turret] = tank.turrets;
  const grid = new CellGrid<ModuleTreeCell>(emptyCell);

  for (const [index, gun] of turret.guns.entries()) {
    grid.cellAt(index + 1, 1).unlock = stockModule(
      ModuleType.MODULE_TYPE_GUN,
      gun.id,
    );
  }

  grid.cellAt(1, 2).unlock = stockModule(
    ModuleType.MODULE_TYPE_TURRET,
    turret.id,
  );
  grid.cellAt(1, 3).unlock = stockModule(
    ModuleType.MODULE_TYPE_ENGINE,
    tank.engines[0].id,
  );
  grid.cellAt(1, 4).unlock = stockModule(
    ModuleType.MODULE_TYPE_TRACKS,
    tank.tracks[0].id,
  );

  return { cells: grid.cells(), columns: grid.columns, rows: grid.rows };
}

/**
 * The client switches to this when any module is bought with something other
 * than xp (season tanks). It ignores the unlock graph past the stock modules
 * and folds the sequence into columns the height of the stock column,
 * alternating direction, with arrows decided purely by position.
 */
function layoutSnake(placements: Placement[]) {
  const ordered = [...placements].sort(
    (a, b) => a.position[0] - b.position[0] || a.position[1] - b.position[1],
  );
  const height = ordered.filter(({ position: [x] }) => x === 1).length;
  const deep = ordered.filter(({ position: [x] }) => x >= 2);

  // The client takes this from whichever deep module sorts last
  const lastOnFirstRow = deep.length > 0 && deep.at(-1)!.position[1] === 1;

  const grid = new CellGrid<ModuleTreeCell>(emptyCell);

  for (const {
    unlock,
    position: [x, y],
  } of ordered) {
    let column = x;
    let row = y;

    if (x >= 2) {
      const index = x - 2;
      const offset = index % height;

      column = Math.floor(index / height) + 2;
      row =
        ((lastOnFirstRow ? ~column : column) & 1) === 0
          ? height - offset
          : offset + 1;
    }

    grid.cellAt(column, row).unlock = unlock;
  }

  const width = Math.ceil(ordered.length / height);

  for (const cell of grid.cells()) {
    const [column, row] = cell.position;
    const i = column - 1;
    const j = row - 1;
    const down = lastOnFirstRow ? i % 2 === 1 : i % 2 === 0;
    const isStart = j === (down ? 0 : height - 1);
    const isEnd = j === (down ? height - 1 : 0);

    // The first column connects to the tank panel on the page this was
    // modeled on, which doesn't exist here, so nothing enters it from the left
    if (isStart && i > 0) {
      cell.lines |= TreeLine.Entry | TreeLine.EntryStraight;
    }
    if (isEnd && i < width - 1) {
      cell.lines |= TreeLine.Exit | TreeLine.ExitStraight;
    }

    if (!isEnd && i > 0) {
      connectCells(grid, cell.position, [column, down ? row + 1 : row - 1]);
    }
  }

  return {
    cells: grid.cells(),
    columns: Math.max(width, grid.columns),
    rows: Math.max(height, grid.rows),
  };
}

function sortSiblings(unlocks: Unlock[]) {
  return [...unlocks].sort(
    (a, b) =>
      (moduleTypeRank.get(a.type) ?? -1) - (moduleTypeRank.get(b.type) ?? -1),
  );
}

/**
 * @param positions hand-authored cells for this tank. When given, the client
 * places exactly those modules and hides the rest instead of running the
 * automatic layout.
 */
export function layoutModuleTree(
  roots: Unlock[],
  getChildren: (unlock: Unlock) => Unlock[],
  positions: ModulePosition[] = [],
) {
  const authored =
    positions.length === 0
      ? undefined
      : new Map<string, Vector2Tuple>(
          positions.map(({ type, id, position }) => [
            `${type}:${id}`,
            [position!.x, position!.y],
          ]),
        );

  // A module's subtree doesn't depend on which parent reached it, so each one
  // is grown once instead of once per path through the unlock graph
  const branches = new Map<string, Branch>();

  // Recursive, so the return type can't be inferred
  const grow = (unlock: Unlock): Branch => {
    const unlockKey = key(unlock);
    const cached = branches.get(unlockKey);

    if (cached !== undefined) return cached;

    const children = sortSiblings(getChildren(unlock)).map(grow);
    const branch = {
      unlock,
      key: unlockKey,
      children,
      leaves:
        children.length === 0
          ? 1
          : children.reduce((total, child) => total + child.leaves, 0),
    } satisfies Branch;

    branches.set(unlockKey, branch);

    return branch;
  };

  // A module unlocked from several parents is laid out once per parent and the
  // last placement wins, same as the client
  const placements = new Map<string, Placement>();
  // Keyed by both ends so shared subtrees don't repeat their connectors
  const edges = new Map<string, [parent: string, child: string]>();
  let isSnake = false;

  const place = (branch: Branch, depth: number, startRow: number) => {
    const position =
      authored === undefined
        ? ([
            depth,
            Math.floor((branch.leaves - 1) / 2) + startRow,
          ] as Vector2Tuple)
        : authored.get(branch.key);

    if (position !== undefined) {
      const { unlock } = branch;

      placements.set(branch.key, { unlock, position });

      if (unlock.cost !== undefined && unlock.cost.type !== "xp") {
        isSnake = true;
      }
    }

    let row = startRow;

    for (const child of branch.children) {
      place(child, depth + 1, row);
      edges.set(`${branch.key}>${child.key}`, [branch.key, child.key]);
      row += child.leaves;
    }
  };

  // The tank itself is the invisible root at depth 0
  let row = 1;

  for (const branch of sortSiblings(roots).map(grow)) {
    place(branch, 1, row);
    row += branch.leaves;
  }

  if (isSnake) return layoutSnake([...placements.values()]);

  const grid = new CellGrid<ModuleTreeCell>(emptyCell);

  for (const {
    unlock,
    position: [x, y],
  } of placements.values()) {
    grid.cellAt(x, y).unlock = unlock;
  }

  for (const [parentKey, childKey] of edges.values()) {
    const parent = placements.get(parentKey);
    const child = placements.get(childKey);

    // Unplaced modules are hidden, and so are the connectors touching them
    if (parent === undefined || child === undefined) continue;

    connectCells(grid, parent.position, child.position);
  }

  return { cells: grid.cells(), columns: grid.columns, rows: grid.rows };
}
