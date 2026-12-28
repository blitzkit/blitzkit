import { Pencil2Icon } from "@radix-ui/react-icons";
import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import { renameSketch } from "../../core/maps/sketches";
import { useStrings } from "../../hooks/useStrings";
import { Button } from "../Button";
import { Dialog } from "../Dialog";
import { IconButton } from "../IconButton";
import { TextField } from "../TextField";
import { Tooltip } from "../Tooltip";

interface MapSandboxSketchRenameProps {
  name: string | null;
  automaticName: string;
}

export function MapSandboxSketchRename({
  name,
  automaticName,
}: MapSandboxSketchRenameProps) {
  const strings = useStrings();

  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  const handleOpenChange = useCallback(
    (next: boolean) => {
      setOpen(next);

      if (next) setValue(name ?? automaticName);
    },
    [name, automaticName],
  );

  const handleOpenAutoFocus = useCallback((event: Event) => {
    event.preventDefault();
    input.current!.focus();
    input.current!.select();
  }, []);

  const handleChange = useCallback(() => {
    setValue(input.current!.value);
  }, []);

  const handleRename = useCallback(() => {
    const trimmed = value.trim();
    const automatic = trimmed.length === 0 || trimmed === automaticName;

    renameSketch(automatic ? null : trimmed);
    setOpen(false);
  }, [value, automaticName]);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      // Enter also confirms a word in input methods like the Japanese one
      if (event.key !== "Enter" || event.nativeEvent.isComposing) return;

      event.preventDefault();
      handleRename();
    },
    [handleRename],
  );

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Tooltip side="bottom" tooltip={strings.maps.rename_sketch.title}>
        <Dialog.Trigger asChild>
          <IconButton color="gray" variant="soft" highContrast>
            <Pencil2Icon />
          </IconButton>
        </Dialog.Trigger>
      </Tooltip>

      <Dialog.Portal>
        <Dialog.Overlay>
          <Dialog.Content
            data-size="minor"
            onOpenAutoFocus={handleOpenAutoFocus}
          >
            <Dialog.Header>
              <Dialog.Title>{strings.maps.rename_sketch.title}</Dialog.Title>
            </Dialog.Header>

            <Dialog.Body>
              <TextField
                ref={input}
                value={value}
                placeholder={automaticName}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
              />
            </Dialog.Body>

            <Dialog.Actions>
              <Dialog.Close asChild>
                <Button color="red" variant="surface">
                  {strings.maps.rename_sketch.cancel}
                </Button>
              </Dialog.Close>

              <Button onClick={handleRename}>
                {strings.maps.rename_sketch.rename}
              </Button>
            </Dialog.Actions>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
