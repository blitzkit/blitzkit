import { Link } from "../Link";
import { Text } from "../Text";
import styles from "./index.module.css";

interface NoResultsProps {
  body: string;
  action: string;
  onAction(): void;
}

export function NoResults({ body, action, onAction }: NoResultsProps) {
  return (
    <div className={styles["no-results"]}>
      <Text lowContrast>
        {body}{" "}
        <Link underline="always" color="red" onClick={onAction}>
          {action}
        </Link>
      </Text>
    </div>
  );
}
