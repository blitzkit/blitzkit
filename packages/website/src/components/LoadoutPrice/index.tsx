import { classNames } from "../../ui/classNames";
import { CurrencyAmount } from "../CurrencyAmount";
import styles from "./index.module.css";

interface LoadoutPriceProps {
  className?: string;
  type: string;
  value: number;
}

// Hangs below the module or augment it is in, which has to be positioned
export function LoadoutPrice({ className, type, value }: LoadoutPriceProps) {
  if (value === 0) return null;

  return (
    <div className={classNames(styles.price, className)}>
      <CurrencyAmount
        size="minor"
        compact
        currency={{ name: type, amount: value }}
      />
    </div>
  );
}
