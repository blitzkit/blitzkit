import { alias } from "@blitzkit/core";
import { useProgress } from "@react-three/drei";
import { Tankopedia } from "../../stores/tankopedia";
import { DuelSide } from "../../types/duelSide";
import { ProgressPercentage } from "../ProgressPercentage";
import styles from "./index.module.css";

export function TankSandboxLoader() {
  const tank = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const revealed = Tankopedia.use((state) => state.revealed);

  const data = useProgress();

  const isVisible = !revealed;

  return (
    <div className={styles.loader} data-visible={isVisible}>
      <img
        className={styles.icon}
        src={alias("api", `tanks/${tank}/icons/big.webp`)}
      />
      <ProgressPercentage value={data.progress} />
    </div>
  );
}
