import { api } from "../../api/dynamic";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Badge } from "../Badge";
import styles from "./index.module.css";

interface TankopediaGameplayTagsProps {
  tags: string[];
}

const gameDefinitions = await api.game();

export function TankopediaGameplayTags({ tags }: TankopediaGameplayTagsProps) {
  const unwrap = useUnwrapper();

  return (
    <div className={styles.tags}>
      {tags.map((tag) => (
        <Badge key={tag} color="gray">
          {unwrap(gameDefinitions.gameplay_tags[tag])}
        </Badge>
      ))}
    </div>
  );
}
