import { useAbsoluteSandboxTab } from "../../hooks/useAbsoluteSandboxTab";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaSandboxTab } from "../../stores/tankopediaPersistent/constants";
import { TankopediaModulesLegendItems } from "../TankopediaModulesLegendItems";
import styles from "./index.module.css";

export function TankopediaModulesLegend() {
  const isModulesTab = useAbsoluteSandboxTab(TankopediaSandboxTab.Modules);
  const showControls = Tankopedia.use((state) => state.showControls);

  return (
    <div className={styles.legend} data-visible={showControls && isModulesTab}>
      <TankopediaModulesLegendItems />
    </div>
  );
}
