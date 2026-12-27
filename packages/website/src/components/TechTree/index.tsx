import { useCallback, useMemo, useRef } from "react";
import { api } from "../../api/dynamic";
import { awaitableAverageDefinitions } from "../../core/awaitables/averageDefinitions";
import {
  techTreeLines,
  type TechTreeLine,
} from "../../core/blitzkit/techTreeLines";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useResearchedTanks } from "../../hooks/useResearchedTanks";
import { useScrollCompensation } from "../../hooks/useScrollCompensation";
import { useTechTreeSelection } from "../../hooks/useTechTreeSelection";
import { techTreeRouteBattles } from "../../tankopedia/techTreeRouteBattles";
import {
  cheapestTechTreeRouteCost,
  techTreeRouteCost,
} from "../../tankopedia/techTreeRouteCost";
import { StickyControls, StickyControlsSurface } from "../StickyControls";
import { TechTreeGrid } from "../TechTreeGrid";
import { TechTreeNations } from "../TechTreeNations";
import { TechTreeRoutes } from "../TechTreeRoutes";
import styles from "./index.module.css";

// Shared, so trees without a selection don't render again
const NO_ROUTES: TechTreeLine[] = [];
// Stands in until the researched tanks are known, and for good when signed out
const NO_TANKS = new Set<number>();

const [gameDefinitions, tankDefinitions, averageDefinitions] =
  await Promise.all([api.game(), api.tanks(), awaitableAverageDefinitions]);

export const TechTree = withLocale(withErrorWrapper(Content));

function Content() {
  const {
    nation,
    tank,
    route: pickedRoute,
    selectNation,
    selectTank,
    selectRoute,
  } = useTechTreeSelection();
  const knownResearchedTanks = useResearchedTanks();
  const header = useRef<HTMLDivElement>(null);

  const researchedTanks = knownResearchedTanks ?? NO_TANKS;

  const routes = useMemo(
    () =>
      tank === undefined ? NO_ROUTES : techTreeLines(tankDefinitions, tank),
    [tank],
  );
  const costs = useMemo(
    () =>
      routes.map((route) =>
        techTreeRouteCost(tankDefinitions, route, researchedTanks),
      ),
    [routes, researchedTanks],
  );
  const battles = useMemo(
    () =>
      routes.map((route) =>
        techTreeRouteBattles(
          tankDefinitions,
          averageDefinitions,
          route,
          researchedTanks,
        ),
      ),
    [routes, researchedTanks],
  );

  const route = pickedRoute ?? costs.indexOf(cheapestTechTreeRouteCost(costs));

  // Opens on the highest tiers, like TechTreeScrollPreflight
  const handleNationChange = useCallback(
    (nation: string) => {
      selectNation(nation);

      const tree = document.getElementById(`tech-tree-${nation}`)!;

      tree.scrollLeft = tree.scrollWidth;
    },
    [selectNation],
  );

  // Keeps the tree under the cursor when selecting a tank brings up its routes
  useScrollCompensation(header);

  return (
    <div className={styles.wrapper}>
      <StickyControls
        ref={header}
        id="tech-tree-header"
        surface={StickyControlsSurface.Page}
        bleed
      >
        <TechTreeNations nation={nation} onNationChange={handleNationChange} />
        <TechTreeRoutes
          costs={costs}
          battles={battles}
          route={route}
          progressKnown={knownResearchedTanks !== null}
          onRouteChange={selectRoute}
        />
      </StickyControls>

      <div className={styles.viewport}>
        {/* All of them, so the server's HTML has whichever the url asks for */}
        {gameDefinitions.nations.map((treeNation) => {
          const isSelected = treeNation === nation;

          return (
            <TechTreeGrid
              key={treeNation}
              nation={treeNation}
              selected={isSelected ? tank : undefined}
              routes={isSelected ? routes : NO_ROUTES}
              route={isSelected ? route : 0}
              researchedTanks={researchedTanks}
              onSelect={selectTank}
            />
          );
        })}
      </div>
    </div>
  );
}
