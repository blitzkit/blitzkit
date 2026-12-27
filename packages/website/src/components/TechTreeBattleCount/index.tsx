import { formatCompact } from "@blitzkit/core";
import { useLocale } from "../../hooks/useLocale";
import { classNames } from "../../ui/classNames";
import { TechTreeBattlesIcon } from "../TechTreeBattlesIcon";
import { Text, type TextProps } from "../Text";
import styles from "./index.module.css";

interface TechTreeBattleCountProps extends Omit<TextProps, "children"> {
  battles: number;
  compact?: boolean;
}

export function TechTreeBattleCount({
  battles,
  compact = false,
  className,
  ...props
}: TechTreeBattleCountProps) {
  const locale = useLocale();

  return (
    <Text className={classNames(styles.battles, className)} {...props}>
      {compact
        ? formatCompact(locale, battles)
        : battles.toLocaleString(locale)}

      <TechTreeBattlesIcon className={styles.icon} />
    </Text>
  );
}
