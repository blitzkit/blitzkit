import { api } from "../../api/dynamic";
import { useAbsoluteDisplay } from "../../hooks/useAbsoluteDisplay";
import { useCamouflageName } from "../../hooks/useCamouflageName";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaDisplay } from "../../stores/tankopediaPersistent/constants";
import styles from "./index.module.css";

const camouflageDefinitions = await api.camouflages();

export function TankopediaCamouflageName() {
  const unwrap = useUnwrapper();
  const camouflageName = useCamouflageName();
  const worn = Tankopedia.use(
    (state) => state.camouflage ?? state.loaders.skin.requested,
  );
  const showControls = Tankopedia.use((state) => state.showControls);
  const isModelDisplay = useAbsoluteDisplay(TankopediaDisplay.Model);

  if (worn === undefined) return null;

  const camouflage = camouflageDefinitions.camouflages[worn];

  return (
    <div className={styles.name} data-visible={showControls && isModelDisplay}>
      <span className={styles.title}>{camouflageName(camouflage)}</span>
      <span className={styles.rarity}>
        {unwrap(camouflageDefinitions.groups[camouflage.group].name)}
      </span>
    </div>
  );
}
