import type { AugmentProgression } from "@blitzkit/protos";
import {
  ChevronLeftIcon,
  MinusCircledIcon,
  PlusCircledIcon,
} from "@radix-ui/react-icons";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  AUGMENT_TREE_PEEK_COLUMNS,
  AUGMENT_TREE_STACKED_QUERY,
} from "../../config/augments";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useStrings } from "../../hooks/useStrings";
import { augmentPath, installedAugments } from "../../tankopedia/augments";
import { layoutAugmentTree } from "../../tankopedia/augmentTreeLayout";
import { PanelVariant } from "../../ui/panelVariant";
import { Button } from "../Button";
import { Card } from "../Card";
import { IconButton } from "../IconButton";
import { LoadoutAugmentsGroup } from "../LoadoutAugmentsGroup";
import { LoadoutAugmentsTree } from "../LoadoutAugmentsTree";
import { LoadoutSection } from "../LoadoutSection";
import { Popover } from "../Popover";
import styles from "./index.module.css";

interface LoadoutAugmentsProps {
  progression: AugmentProgression;
  selected: number[];
  onToggle: (id: number) => void;
  onStock: () => void;
  onMaximize: () => void;
}

type InteractOutsideHandler = NonNullable<
  ComponentProps<typeof Popover.Content>["onInteractOutside"]
>;

function preventDefault(event: Event) {
  event.preventDefault();
}

// The tree leads into the final group, and only its end is there until it opens:
// out of the sidebar, or upwards where the loadout is stacked. Outside of the
// sidebar it takes a tree of its own, which covers the end of the other one.
// Hovering opens the sidebar's, touching and the keyboard go through the toggle
export function LoadoutAugments({
  progression,
  selected,
  onToggle,
  onStock,
  onMaximize,
}: LoadoutAugmentsProps) {
  const { group } = progression;
  const strings = useStrings();
  const isStacked = useMediaQuery(AUGMENT_TREE_STACKED_QUERY);
  const augments = useRef<HTMLDivElement>(null);
  const [isTreeOpen, setIsTreeOpen] = useState(false);
  const [hovered, setHovered] = useState<number>();
  const layout = useMemo(() => layoutAugmentTree(progression), [progression]);
  const path = useMemo(
    () =>
      hovered === undefined ? undefined : augmentPath(progression, hovered),
    [progression, hovered],
  );

  const handleTreeToggle = useCallback(
    () => setIsTreeOpen((isOpen) => !isOpen),
    [],
  );

  const handlePointerEnter = useCallback(
    (event: PointerEvent) => {
      if (!isStacked && event.pointerType !== "touch") setIsTreeOpen(true);
    },
    [isStacked],
  );

  const handlePointerLeave = useCallback(
    (event: PointerEvent) => {
      if (!isStacked && event.pointerType !== "touch") setIsTreeOpen(false);
    },
    [isStacked],
  );

  const handleInteractOutside = useCallback<InteractOutsideHandler>((event) => {
    if (augments.current!.contains(event.target as Node)) {
      event.preventDefault();
    }
  }, []);

  const installed = useMemo(
    () => installedAugments(progression, selected),
    [progression, selected],
  );

  const treeProps = {
    layout,
    installed,
    path,
    onHover: setHovered,
    onToggle,
  };
  const size = {
    "--columns": layout.columns,
    "--rows": layout.rows,
    "--peek-columns": AUGMENT_TREE_PEEK_COLUMNS,
  } as CSSProperties;
  const actions = (
    <div className={styles.actions}>
      <Button
        highContrast
        color="gray"
        size="minor"
        variant="soft"
        onClick={onStock}
      >
        {strings.tanks.loadout.stock}
      </Button>

      <Button
        highContrast
        color="gray"
        size="minor"
        variant="soft"
        onClick={onMaximize}
      >
        {strings.tanks.loadout.maxed}
      </Button>
    </div>
  );

  return (
    <LoadoutSection
      title={strings.tanks.loadout.augments}
      actions={
        <>
          <IconButton
            highContrast
            color="gray"
            size="minor"
            variant="ghost"
            onClick={onStock}
          >
            <MinusCircledIcon />
          </IconButton>

          <IconButton
            highContrast
            color="gray"
            size="minor"
            variant="ghost"
            onClick={onMaximize}
          >
            <PlusCircledIcon />
          </IconButton>
        </>
      }
    >
      <Popover.Root open={isTreeOpen} onOpenChange={setIsTreeOpen}>
        {/* The drawer is in here so that moving into it doesn't count as leaving */}
        <div
          ref={augments}
          className={styles.augments}
          style={size}
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
        >
          <div className={styles.peek} data-open={isTreeOpen}>
            <div className={styles.content} inert={!isStacked || !isTreeOpen}>
              {actions}

              <LoadoutAugmentsTree
                {...treeProps}
                isOpen={isStacked && isTreeOpen}
                hovered={isStacked ? hovered : undefined}
              />
            </div>

            <IconButton
              highContrast
              className={styles.toggle}
              color="gray"
              radius="2"
              variant="ghost"
              onClick={handleTreeToggle}
            >
              <ChevronLeftIcon className={styles.chevron} />
            </IconButton>
          </div>

          <Popover.Anchor>
            {group !== undefined && (
              <LoadoutAugmentsGroup
                group={group}
                selected={selected}
                hovered={hovered}
                onHover={setHovered}
                onToggle={onToggle}
              />
            )}
          </Popover.Anchor>

          {!isStacked && (
            <Popover.Portal>
              <Popover.Content
                hideWhenDetached
                className={styles.drawer}
                style={size}
                variant={PanelVariant.Bare}
                side="left"
                avoidCollisions={false}
                onOpenAutoFocus={preventDefault}
                onInteractOutside={handleInteractOutside}
              >
                <Card className={styles.panel}>{actions}</Card>

                <div className={styles.reveal}>
                  <LoadoutAugmentsTree
                    isOpen
                    {...treeProps}
                    hovered={hovered}
                  />
                </div>
              </Popover.Content>
            </Popover.Portal>
          )}
        </div>
      </Popover.Root>
    </LoadoutSection>
  );
}
