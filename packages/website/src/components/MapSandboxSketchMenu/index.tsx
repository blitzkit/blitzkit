import { literals } from "@blitzkit/i18n";
import {
  CaretDownIcon,
  DotFilledIcon,
  PlusIcon,
  Share2Icon,
} from "@radix-ui/react-icons";
import { useCallback } from "react";
import { api } from "../../api/dynamic";
import { mapSketches, UNTOUCHED_SKETCHES } from "../../core/maps/mapSketches";
import { createSketch, selectSketch } from "../../core/maps/sketches";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import { Maps, MapView } from "../../stores/maps";
import { MapsPersistent } from "../../stores/mapsPersistent";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { IconButton } from "../IconButton";
import { MapSandboxSketchDelete } from "../MapSandboxSketchDelete";
import { MapSandboxSketchRename } from "../MapSandboxSketchRename";
import { SandboxEdge, SandboxEdgeSide } from "../SandboxEdge";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

const maps = await api.maps();

export function MapSandboxSketchMenu() {
  const strings = useStrings();
  const unwrap = useUnwrapper();

  const id = Maps.use((state) => state.id);
  const visible = Maps.use(
    (state) => state.revealed && state.view === MapView.Minimap,
  );
  const redoable = Maps.use((state) => state.drawing.undone.length > 0);
  const sketches = MapsPersistent.useDeferred(
    (state) => mapSketches(state, id),
    UNTOUCHED_SKETCHES,
  );

  const map = unwrap(maps.maps[id].name!);
  const automaticNames = sketches.list.map(({ number }) =>
    literals(strings.maps.automatic_sketch_name, { map, number }),
  );
  const names = sketches.list.map(
    (sketch, index) => sketch.name ?? automaticNames[index],
  );
  const selected = sketches.list[sketches.selected];

  const handleSelect = useCallback((value: string) => {
    const index = Number(value);

    selectSketch(index);
  }, []);

  return (
    <SandboxEdge side={SandboxEdgeSide.Top} visible={visible}>
      <div className={styles.menu}>
        {/* TODO: implement sharing */}
        <Tooltip side="bottom" tooltip={strings.maps.share_sketch}>
          <IconButton color="gray" variant="soft" highContrast>
            <Share2Icon />
          </IconButton>
        </Tooltip>

        <MapSandboxSketchDelete
          name={names[sketches.selected]}
          empty={selected.strokes.length === 0 && !redoable}
          disabled={sketches === UNTOUCHED_SKETCHES}
        />

        <DropdownMenu.Root modal={false}>
          <DropdownMenu.Trigger asChild>
            <Button color="gray" variant="soft" highContrast>
              <span className={styles.name}>{names[sketches.selected]}</span>
              <CaretDownIcon />
            </Button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content side="bottom">
              <DropdownMenu.RadioGroup
                value={`${sketches.selected}`}
                onValueChange={handleSelect}
              >
                {names.map((name, index) => (
                  <DropdownMenu.RadioItem key={index} value={`${index}`}>
                    <DropdownMenu.ItemIndicator>
                      <DotFilledIcon />
                    </DropdownMenu.ItemIndicator>

                    {name}
                  </DropdownMenu.RadioItem>
                ))}
              </DropdownMenu.RadioGroup>

              <DropdownMenu.Separator />

              <DropdownMenu.Item onSelect={createSketch}>
                {strings.maps.create_sketch}
                <PlusIcon />
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>

        <MapSandboxSketchRename
          name={selected.name}
          automaticName={automaticNames[sketches.selected]}
        />
      </div>
    </SandboxEdge>
  );
}
