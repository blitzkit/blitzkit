import { TECH_TREE_CURRENCIES } from "../../config/techTreeCurrencies";
import type { TechTreeRouteBattles } from "../../tankopedia/techTreeRouteBattles";
import type { TechTreeRouteCost } from "../../tankopedia/techTreeRouteCost";
import { TechTreeBattleCount } from "../TechTreeBattleCount";
import { CurrencyAmount } from "../CurrencyAmount";
import styles from "./index.module.css";

interface TechTreeCurrenciesProps {
  cost: TechTreeRouteCost;
  // Null when a tank along the way has no averages
  battles: TechTreeRouteBattles | null;
  // Which of the two costs to show
  part: keyof TechTreeRouteCost;
}

// Skips what the route never costs, but shows a zero for what is paid off.
// Battles are left out at zero instead
export function TechTreeCurrencies({
  cost,
  battles,
  part,
}: TechTreeCurrenciesProps) {
  return (
    <div className={styles.currencies}>
      {[...TECH_TREE_CURRENCIES]
        .filter(([key]) => cost.full[key] > 0)
        .map(([key, name]) => (
          <CurrencyAmount
            key={key}
            className={styles.amount}
            compact
            currency={{ name, amount: cost[part][key] }}
          />
        ))}

      {battles !== null && battles[part] !== 0 && (
        <TechTreeBattleCount battles={battles[part]} compact />
      )}
    </div>
  );
}
