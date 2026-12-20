import { useStrings } from "../../hooks/useStrings";
import { Tankle as TankleStore } from "../../stores/tankle";
import { classNames } from "../../ui/classNames";
import { Text } from "../Text";
import styles from "./index.module.css";

interface TankleStatsProps {
  className?: string;
}

export function TankleStats({ className }: TankleStatsProps) {
  const strings = useStrings();
  const correctGuesses = TankleStore.use((state) => state.correctGuesses);
  const totalGuesses = TankleStore.use((state) => state.totalGuesses);
  const streak = TankleStore.use((state) => state.streak);

  const tiles = [
    { key: "streak", label: strings.tankle.stats.streak, value: `${streak}` },
    {
      key: "win_rate",
      label: strings.tankle.stats.win_rate,
      value:
        totalGuesses === 0
          ? "-"
          : `${Math.round((correctGuesses / totalGuesses) * 100)}%`,
    },
    {
      key: "played",
      label: strings.tankle.stats.played,
      value: `${totalGuesses}`,
    },
  ];

  return (
    <div className={classNames(styles.stats, className)}>
      {tiles.map(({ key, label, value }) => (
        <div key={key} className={styles.tile}>
          <Text size="minor" lowContrast>
            {label}
          </Text>
          <Text size="major" weight="bold">
            {value}
          </Text>
        </div>
      ))}
    </div>
  );
}
