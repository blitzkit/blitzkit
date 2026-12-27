import { literals } from "@blitzkit/i18n/src/literals";
import { CaretLeftIcon, CaretRightIcon } from "@radix-ui/react-icons";
import { useRef } from "react";
import { useScrollCompensation } from "../../hooks/useScrollCompensation";
import { useStrings } from "../../hooks/useStrings";
import type { TechTreeRouteBattles } from "../../tankopedia/techTreeRouteBattles";
import type {
  TechTreeCost,
  TechTreeRouteCost,
} from "../../tankopedia/techTreeRouteCost";
import { IconButton } from "../IconButton";
import { InlineSkeleton } from "../InlineSkeleton";
import { TechTreeCurrencies } from "../TechTreeCurrencies";
import { Text } from "../Text";
import styles from "./index.module.css";

function isFree(cost: TechTreeCost) {
  return Object.values(cost).every((amount) => amount === 0);
}

interface CostsProps {
  // Null until hydration reads the tank from the url
  cost: TechTreeRouteCost | null;
  battles: TechTreeRouteBattles | null;
  progressKnown: boolean;
}

// Both rows are always there, so the header is as tall as it will get from the
// first paint; the css hides what TechTreePreflight and Preflight rule out
function Costs({ cost, battles, progressKnown }: CostsProps) {
  const strings = useStrings();

  let full = <InlineSkeleton className={styles.skeleton} />;
  let remaining = <InlineSkeleton className={styles.skeleton} />;

  if (cost !== null) {
    full = <TechTreeCurrencies cost={cost} battles={battles} part="full" />;
  }

  if (cost !== null && progressKnown) {
    remaining = (
      <TechTreeCurrencies cost={cost} battles={battles} part="remaining" />
    );

    if (isFree(cost.remaining) && !isFree(cost.full)) {
      remaining = (
        <Text className={styles.label}>{strings.tech_tree.researched}</Text>
      );
    }
  }

  return (
    <div className={styles.costs}>
      <Text className={styles.label} lowContrast>
        {strings.tech_tree.full_cost}
      </Text>

      {full}

      <div className={styles.remaining}>
        <Text className={styles.label} lowContrast>
          {strings.tech_tree.remaining}
        </Text>

        {remaining}
      </div>
    </div>
  );
}

interface TechTreeRoutesProps {
  // Of every route to the selected tank, none when nothing is selected
  costs: TechTreeRouteCost[];
  battles: (TechTreeRouteBattles | null)[];
  // Index of the selected route
  route: number;
  // Whether the researched tanks are in yet
  progressKnown: boolean;
  onRouteChange: (route: number) => void;
}

export function TechTreeRoutes({
  costs,
  battles,
  route,
  progressKnown,
  onRouteChange,
}: TechTreeRoutesProps) {
  const strings = useStrings();

  const bar = useRef<HTMLDivElement>(null);
  const count = costs.length;

  // Keeps the tree under the cursor when selecting a tank brings up its costs
  useScrollCompensation(bar);

  return (
    <div ref={bar} className={styles.row}>
      <div className={styles.switcher}>
        <IconButton
          variant="soft"
          color="gray"
          highContrast
          disabled={count <= 1}
          onClick={() => onRouteChange((route - 1 + count) % count)}
        >
          <CaretLeftIcon />
        </IconButton>

        <Text className={styles.label}>
          {literals(strings.tech_tree.route, { index: route + 1, count })}
        </Text>

        <IconButton
          variant="soft"
          color="gray"
          highContrast
          disabled={count <= 1}
          onClick={() => onRouteChange((route + 1) % count)}
        >
          <CaretRightIcon />
        </IconButton>
      </div>

      <Costs
        cost={count === 0 ? null : costs[route]}
        battles={count === 0 ? null : battles[route]}
        progressKnown={progressKnown}
      />
    </div>
  );
}
