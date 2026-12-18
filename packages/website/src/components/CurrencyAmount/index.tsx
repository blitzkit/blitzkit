import { alias } from "@blitzkit/core";
import type { Currency } from "@blitzkit/protos";
import { useLocale } from "../../hooks/useLocale";
import { classNames } from "../../ui/classNames";
import { Text, type TextProps } from "../Text";
import styles from "./index.module.css";

export interface CurrencyAmountProps extends Omit<TextProps, "children"> {
  currency: Currency;
}

export function CurrencyAmount({
  currency,
  className,
  ...props
}: CurrencyAmountProps) {
  const locale = useLocale();
  const icon = alias("media", `icons/${currency.name}.webp`);

  return (
    <span className={styles.currency}>
      <Text className={classNames(styles.amount, className)} {...props}>
        {currency.amount.toLocaleString(locale)}
      </Text>
      <img className={styles.icon} src={icon} />
    </span>
  );
}
