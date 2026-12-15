import { api } from "../../api/dynamic";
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
  const display = Tankopedia.use((state) => state.loaders.display.loaded);

  if (worn === undefined) return null;

  const camouflage = camouflageDefinitions.camouflages[worn];

  return (
    <div
      className={styles.name}
      data-visible={showControls && display === TankopediaDisplay.Model}
    >
      <span className={styles.title}>{camouflageName(camouflage)}</span>
      <span className={styles.rarity}>
        {unwrap(camouflageDefinitions.groups[camouflage.group].name)}
      </span>
    </div>
  );
}
