import type { TankDefinitions, TechTree } from "@blitzkit/protos";
import type { Vector2Tuple } from "three";
import type { TechTreeLine } from "../core/blitzkit/techTreeLines";
import { CellGrid } from "./cellGrid";
import { connectCells, type ConnectorCell } from "./treeConnectors";

export interface TechTreeCell extends ConnectorCell {
  // Missing for empty cells that only carry a connector line
  tank?: number;
}

export enum TechTreeDirection {
  Right = "right",
  RightUp = "right-up",
  RightDown = "right-down",
  Up = "up",
  Down = "down",
}

// From one tank of the active route to the next
export interface TechTreeStep {
  from: number;
  to: number;
  // Of the tank it leaves
  position: Vector2Tuple;
  direction: TechTreeDirection;
}

function stepDirection(
  [fromColumn, fromRow]: Vector2Tuple,
  [toColumn, toRow]: Vector2Tuple,
) {
  if (fromColumn === toColumn) {
    return toRow > fromRow ? TechTreeDirection.Down : TechTreeDirection.Up;
  }

  if (toRow === fromRow) return TechTreeDirection.Right;

  return toRow > fromRow
    ? TechTreeDirection.RightDown
    : TechTreeDirection.RightUp;
}

function emptyCell(column: number, row: number) {
  return { position: [column, row], lines: 0 } satisfies TechTreeCell;
}

// Follows how the game builds a nation's tank tree: every tank sits where the
// nation's file puts it, and only edges between two placed tanks are drawn.
//
// Rows differ from the game in two ways. Empty ones before the first tank are
// dropped: the hybrid nation is a single line on row 4, which would leave a
// hole above it. The premium ones move from the top to the bottom
export function layoutTechTree(
  tankDefinitions: TankDefinitions,
  techTree: TechTree,
  // Laid out a second time on their own, and the active one a third time
  routes: TechTreeLine[],
  activeRoute: number,
) {
  const { tanks } = tankDefinitions;
  const grid = new CellGrid<TechTreeCell>(emptyCell);
  const routeGrid = new CellGrid<ConnectorCell>(emptyCell);
  const activeRouteGrid = new CellGrid<ConnectorCell>(emptyCell);
  const activeSteps: TechTreeStep[] = [];
  const routeTanks = new Set(routes.flat());
  // Nothing is selected when there are no routes
  const activeRouteTanks = new Set(routes[activeRoute]);

  const fileRows = techTree.tanks.map(({ position }) => position!.y);
  const emptyRows = Math.min(...fileRows) - 1;
  const rows = Math.max(...fileRows) - emptyRows;
  const premiumRows = Math.max(0, techTree.premium_rows - emptyRows);
  const regularRows = rows - premiumRows;

  const positions = new Map(
    techTree.tanks.map(({ id, position }) => {
      const row = position!.y - emptyRows;
      const movedRow =
        row > premiumRows ? row - premiumRows : row + regularRows;

      return [id, [position!.x, movedRow] as Vector2Tuple];
    }),
  );

  for (const [id, position] of positions) {
    grid.cellAt(...position).tank = id;

    const parents = tanks[id].ancestors.filter((parent) =>
      positions.has(parent),
    );
    const hasSeveralParents = parents.length > 1;

    for (const parent of parents) {
      const parentPosition = positions.get(parent)!;

      connectCells(grid, parentPosition, position, hasSeveralParents);

      if (routeTanks.has(id) && routeTanks.has(parent)) {
        connectCells(routeGrid, parentPosition, position, hasSeveralParents);
      }

      if (activeRouteTanks.has(id) && activeRouteTanks.has(parent)) {
        connectCells(
          activeRouteGrid,
          parentPosition,
          position,
          hasSeveralParents,
        );
        activeSteps.push({
          from: parent,
          to: id,
          position: parentPosition,
          direction: stepDirection(parentPosition, position),
        });
      }
    }
  }

  return {
    cells: grid.cells(),
    routeCells: routeGrid.cells(),
    activeRouteCells: activeRouteGrid.cells(),
    activeSteps,
    routeTanks,
    activeRouteTanks,
    columns: grid.columns,
    regularRows,
    premiumRows,
  };
}
