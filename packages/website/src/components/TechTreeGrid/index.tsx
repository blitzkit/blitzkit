import { memo, useMemo } from "react";
import { api } from "../../api/dynamic";
import { awaitableAverageDefinitions } from "../../core/awaitables/averageDefinitions";
import type { TechTreeLine } from "../../core/blitzkit/techTreeLines";
import { battlesToResearch } from "../../tankopedia/battlesToResearch";
import { layoutTechTree } from "../../tankopedia/techTreeLayout";
import { TechTreeBattles } from "../TechTreeBattles";
import { TechTreeTank } from "../TechTreeTank";
import { TreeConnectors } from "../TreeConnectors";
import styles from "./index.module.css";

const [tankDefinitions, techTreeDefinitions, averageDefinitions] =
  await Promise.all([api.tanks(), api.techTree(), awaitableAverageDefinitions]);

interface TechTreeGridProps {
  nation: string;
  selected?: number;
  // Every route to the selected tank, and the index of the one that stands out
  routes: TechTreeLine[];
  route: number;
  researchedTanks: Set<number>;
  onSelect: (tank: number) => void;
}

// Every nation's tree is on the page, so only the ones that change render again
export const TechTreeGrid = memo(function TechTreeGrid({
  nation,
  selected,
  routes,
  route,
  researchedTanks,
  onSelect,
}: TechTreeGridProps) {
  const techTree = techTreeDefinitions.trees[nation];
  const {
    cells,
    routeCells,
    activeRouteCells,
    activeSteps,
    routeTanks,
    activeRouteTanks,
    columns,
    regularRows,
    premiumRows,
  } = useMemo(
    () => layoutTechTree(tankDefinitions, techTree, routes, route),
    [techTree, routes, route],
  );

  const rows = regularRows + premiumRows;

  return (
    <div
      id={`tech-tree-${nation}`}
      className={styles.scroller}
      data-shown-for={nation}
    >
      <div className={styles.body}>
        {premiumRows > 0 && (
          <div
            className={styles.premium}
            style={{ height: `${(100 * premiumRows) / rows}%` }}
          />
        )}

        <div
          className={styles.tree}
          style={{
            gridTemplateColumns: `repeat(${columns}, var(--node-width))`,
            gridTemplateRows: `repeat(${rows}, 1fr)`,
          }}
        >
          {cells.map(({ position: [column, row], lines, tank }) => (
            <div
              key={`${column},${row}`}
              data-tank={
                tank === undefined
                  ? undefined
                  : tankDefinitions.tanks[tank].slug
              }
              className={styles.cell}
              style={{ gridColumn: column, gridRow: row }}
            >
              <TreeConnectors lines={lines} />

              {tank !== undefined && (
                <TechTreeTank
                  tank={tankDefinitions.tanks[tank]}
                  onRoute={routeTanks.has(tank)}
                  onActiveRoute={activeRouteTanks.has(tank)}
                  selected={tank === selected}
                  researched={researchedTanks.has(tank)}
                  onSelect={onSelect}
                />
              )}
            </div>
          ))}

          {/* After every other line, since lines of different edges overlap */}
          {routeCells.map(({ position: [column, row], lines }) => (
            <div
              key={`route-${column},${row}`}
              className={styles["route-cell"]}
              style={{ gridColumn: column, gridRow: row }}
            >
              <TreeConnectors lines={lines} className={styles.route} />
            </div>
          ))}

          {activeRouteCells.map(({ position: [column, row], lines }) => (
            <div
              key={`active-route-${column},${row}`}
              className={styles["route-cell"]}
              style={{ gridColumn: column, gridRow: row }}
            >
              <TreeConnectors
                lines={lines}
                className={styles["active-route"]}
              />
            </div>
          ))}

          {activeSteps.map(
            ({ from, to, position: [column, row], direction }) => {
              const battles = battlesToResearch(
                tankDefinitions,
                averageDefinitions,
                from,
                to,
              );

              if (battles === null) return null;

              return (
                <div
                  key={`step-${to}`}
                  className={styles["route-cell"]}
                  style={{ gridColumn: column, gridRow: row }}
                >
                  <TechTreeBattles battles={battles} direction={direction} />
                </div>
              );
            },
          )}
        </div>
      </div>
    </div>
  );
});
