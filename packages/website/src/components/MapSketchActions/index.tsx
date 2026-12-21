import { ResetIcon, TrashIcon } from "@radix-ui/react-icons";
import {
  clearSketch,
  redoSketch,
  undoSketch,
} from "../../core/maps/sketchHistory";
import { useStrings } from "../../hooks/useStrings";
import { MapSketch } from "../../stores/mapSketch";
import { AlertDialog } from "../AlertDialog";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

export function MapSketchActions() {
  const strings = useStrings();

  const canUndo = MapSketch.use((state) => state.elements.length > 0);
  const canRedo = MapSketch.use((state) => state.undone.length > 0);

  return (
    <div className={styles.actions}>
      <Tooltip side="top" tooltip={strings.maps.sketch.undo}>
        <IconButton
          color="gray"
          variant="ghost"
          highContrast
          disabled={!canUndo}
          onClick={undoSketch}
        >
          <ResetIcon />
        </IconButton>
      </Tooltip>

      <Tooltip side="top" tooltip={strings.maps.sketch.redo}>
        <IconButton
          className={styles.redo}
          color="gray"
          variant="ghost"
          highContrast
          disabled={!canRedo}
          onClick={redoSketch}
        >
          <ResetIcon />
        </IconButton>
      </Tooltip>

      <div className={styles.divider} />

      <AlertDialog.Root>
        <Tooltip side="top" tooltip={strings.maps.sketch.clear}>
          <AlertDialog.Trigger asChild>
            <IconButton
              color="red"
              variant="ghost"
              disabled={!canUndo && !canRedo}
            >
              <TrashIcon />
            </IconButton>
          </AlertDialog.Trigger>
        </Tooltip>

        <AlertDialog.Portal>
          <AlertDialog.Overlay>
            <AlertDialog.Content>
              <AlertDialog.Title>
                {strings.maps.sketch.clear_confirm.title}
              </AlertDialog.Title>
              <AlertDialog.Description>
                {strings.maps.sketch.clear_confirm.description}
              </AlertDialog.Description>

              <AlertDialog.Actions>
                <AlertDialog.Cancel asChild>
                  <Button color="gray" variant="soft">
                    {strings.maps.sketch.clear_confirm.cancel}
                  </Button>
                </AlertDialog.Cancel>

                <AlertDialog.Action asChild>
                  <Button color="red" onClick={clearSketch}>
                    {strings.maps.sketch.clear_confirm.confirm}
                  </Button>
                </AlertDialog.Action>
              </AlertDialog.Actions>
            </AlertDialog.Content>
          </AlertDialog.Overlay>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
