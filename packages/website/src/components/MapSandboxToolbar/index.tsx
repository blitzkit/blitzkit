import { HandIcon, Pencil1Icon } from "@radix-ui/react-icons";
import { MapBoardMode, Maps, MapView } from "../../stores/maps";
import { MapSandboxToolbarButton } from "../MapSandboxToolbarButton";
import styles from "./index.module.css";

export function MapSandboxToolbar() {
  const visible = Maps.use(
    (state) => state.revealed && state.view === MapView.Minimap,
  );

  return (
    <div className={styles.toolbar} data-visible={visible}>
      <MapSandboxToolbarButton mode={MapBoardMode.Grab}>
        <HandIcon />
      </MapSandboxToolbarButton>

      <MapSandboxToolbarButton mode={MapBoardMode.Edit}>
        <Pencil1Icon />
      </MapSandboxToolbarButton>
    </div>
  );
}
