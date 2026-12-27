import { TechTreeDirection } from "../../tankopedia/techTreeLayout";
import { TechTreeBattleCount } from "../TechTreeBattleCount";
import styles from "./index.module.css";

interface TechTreeBattlesProps {
  battles: number;
  // Where the line it sits next to goes from the tank
  direction: TechTreeDirection;
}

// Fills the cell of the tank the battles are played in, which has to be
// positioned
export function TechTreeBattles({ battles, direction }: TechTreeBattlesProps) {
  return (
    <TechTreeBattleCount
      className={styles.battles}
      battles={battles}
      size="minor"
      lowContrast
      data-direction={direction}
    />
  );
}
