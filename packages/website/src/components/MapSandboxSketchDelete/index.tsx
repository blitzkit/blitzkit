import { literals } from "@blitzkit/i18n";
import { TrashIcon } from "@radix-ui/react-icons";
import { useCallback, useState } from "react";
import { deleteSketch } from "../../core/maps/sketches";
import { useStrings } from "../../hooks/useStrings";
import { AlertDialog } from "../AlertDialog";
import { Button } from "../Button";
import { IconButton } from "../IconButton";
import { Tooltip } from "../Tooltip";

interface MapSandboxSketchDeleteProps {
  name: string;
  empty: boolean;
  disabled: boolean;
}

export function MapSandboxSketchDelete({
  name,
  empty,
  disabled,
}: MapSandboxSketchDeleteProps) {
  const strings = useStrings();

  const [open, setOpen] = useState(false);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      // Nothing is lost without anything to undo or redo, so it goes without asking
      if (next && empty) deleteSketch();
      else setOpen(next);
    },
    [empty],
  );

  return (
    <AlertDialog.Root open={open} onOpenChange={handleOpenChange}>
      <Tooltip side="bottom" tooltip={strings.maps.delete_sketch.delete}>
        <AlertDialog.Trigger asChild>
          <IconButton color="red" variant="soft" disabled={disabled}>
            <TrashIcon />
          </IconButton>
        </AlertDialog.Trigger>
      </Tooltip>

      <AlertDialog.Portal>
        <AlertDialog.Overlay>
          <AlertDialog.Content>
            <AlertDialog.Header>
              <AlertDialog.Title>
                {strings.maps.delete_sketch.title}
              </AlertDialog.Title>
              <AlertDialog.Description>
                {literals(strings.maps.delete_sketch.description, { name })}
              </AlertDialog.Description>
            </AlertDialog.Header>

            <AlertDialog.Actions>
              <AlertDialog.Cancel asChild>
                <Button color="gray" variant="surface">
                  {strings.maps.delete_sketch.cancel}
                </Button>
              </AlertDialog.Cancel>

              <AlertDialog.Action asChild>
                <Button color="red" onClick={deleteSketch}>
                  {strings.maps.delete_sketch.delete}
                </Button>
              </AlertDialog.Action>
            </AlertDialog.Actions>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
