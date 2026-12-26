import { useStrings } from "../../hooks/useStrings";
import { Tankdle as TankdleStore } from "../../stores/tankdle";
import { classNames } from "../../ui/classNames";
import { Text } from "../Text";
import styles from "./index.module.css";

interface TankdleStatsProps {
  className?: string;
}

export function TankdleStats({ className }: TankdleStatsProps) {
  const strings = useStrings();
  const correctGuesses = TankdleStore.use((state) => state.correctGuesses);
  const totalGuesses = TankdleStore.use((state) => state.totalGuesses);
  const streak = TankdleStore.use((state) => state.streak);

  const stats = [
    { key: "streak", label: strings.tankdle.stats.streak, value: `${streak}` },
    {
      key: "win_rate",
      label: strings.tankdle.stats.win_rate,
      value:
        totalGuesses === 0
          ? "-"
          : `${Math.round((correctGuesses / totalGuesses) * 100)}%`,
    },
    {
      key: "played",
      label: strings.tankdle.stats.played,
      value: `${totalGuesses}`,
    },
  ];

  return (
    <div className={classNames(styles.stats, className)}>
      {stats.map(({ key, label, value }) => (
        <div key={key} className={styles.stat}>
          <Text size="major" weight="bold">
            {value}
          </Text>
          <Text size="minor" lowContrast>
            {label}
          </Text>
        </div>
      ))}
    </div>
  );
}
