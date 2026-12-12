import { alias } from "@blitzkit/core";
import type { Currency } from "@blitzkit/protos";
import { useLocale } from "../../hooks/useLocale";
import { Text } from "../Text";
import styles from "./index.module.css";

export interface CurrencyAmountProps {
  currency: Currency;
}

export function CurrencyAmount({ currency }: CurrencyAmountProps) {
  const locale = useLocale();
  const icon = alias("media", `icons/${currency.name}.webp`);

  return (
    <div className={styles.currency}>
      <img className={styles.icon} src={icon} alt="" />
      <Text>{currency.amount.toLocaleString(locale)}</Text>
    </div>
  );
}
