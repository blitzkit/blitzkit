import { Text } from "../Text";
import styles from "./index.module.css";

interface LoadoutDetailsHeaderProps {
  title?: string;
  description?: string;
}

export function LoadoutDetailsHeader({
  title,
  description,
}: LoadoutDetailsHeaderProps) {
  return (
    <div className={styles.header}>
      {title !== undefined && <Text>{title}</Text>}
      {description !== undefined && (
        <Text lowContrast relaxed prettyWrap data-tooltip-fixed-width>
          {description}
        </Text>
      )}
    </div>
  );
}
