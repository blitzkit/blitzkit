import { ResourceType } from "@blitzkit/core";
import { CurrencyAmount } from "../CurrencyAmount";
import styles from "./index.module.css";

interface LoadoutAugmentsPriceProps {
  xp: number;
}

export function LoadoutAugmentsPrice({ xp }: LoadoutAugmentsPriceProps) {
  return (
    <div className={styles.price}>
      <CurrencyAmount
        compact
        size="minor"
        currency={{ name: ResourceType.Xp, amount: xp }}
      />
    </div>
  );
}
