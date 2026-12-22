import { alias, formatCompact } from "@blitzkit/core";
import { useLocale } from "../../hooks/useLocale";
import { classNames } from "../../ui/classNames";
import { LazyImage } from "../LazyImage";
import { Text } from "../Text";
import styles from "./index.module.css";

interface LoadoutPriceProps {
  className?: string;
  type: string;
  value: number;
}

// Hangs below the module or augment it is in, which has to be positioned
export function LoadoutPrice({ className, type, value }: LoadoutPriceProps) {
  const locale = useLocale();

  if (value === 0) return null;

  return (
    <div className={classNames(styles.price, className)}>
      <Text size="minor">{formatCompact(locale, value)}</Text>
      <LazyImage
        className={styles.icon}
        alt={type}
        src={alias("media", `icons/${type}.webp`)}
      />
    </div>
  );
}
