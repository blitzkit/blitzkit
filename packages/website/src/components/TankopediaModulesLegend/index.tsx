import { useAbsoluteSandboxTab } from "../../hooks/useAbsoluteSandboxTab";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { SandboxEdge, SandboxEdgeSide } from "../SandboxEdge";
import { TankopediaModulesLegendItems } from "../TankopediaModulesLegendItems";
import styles from "./index.module.css";

export function TankopediaModulesLegend() {
  const isModulesTab = useAbsoluteSandboxTab(TankopediaSandboxTab.Modules);
  const showControls = Tankopedia.use((state) => state.showControls);

  return (
    <SandboxEdge
      className={styles.legend}
      side={SandboxEdgeSide.Right}
      visible={showControls && isModulesTab}
    >
      <TankopediaModulesLegendItems />
    </SandboxEdge>
  );
}
