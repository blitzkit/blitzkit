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
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  AUGMENT_TREE_PEEK_COLUMNS,
  AUGMENT_TREE_STACKED_QUERY,
} from "../../config/augments";
import { useDismiss } from "../../hooks/useDismiss";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useStrings } from "../../hooks/useStrings";
import { augmentPath, installedAugments } from "../../tankopedia/augments";
import { layoutAugmentTree } from "../../tankopedia/augmentTreeLayout";
import { IconButton } from "../IconButton";
import { LoadoutAugmentsGroup } from "../LoadoutAugmentsGroup";
import { LoadoutAugmentsTree } from "../LoadoutAugmentsTree";
import { LoadoutSection } from "../LoadoutSection";
import styles from "./index.module.css";

interface LoadoutAugmentsProps {
  progression: AugmentProgression;
  selected: number[];
  onToggle: (id: number) => void;
  onStock: () => void;
  onMaximize: () => void;
}

// The tree leads into the final group, and only its end is there until it opens:
// out of the sidebar, or upwards where the loadout is stacked. The sidebar has to
// let it out, which it does while there is a `data-expanded` inside. Hovering opens the sidebar's, touching and the keyboard go through the toggle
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
  const section = useRef<HTMLDivElement>(null);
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

  const handleDismiss = useCallback(() => setIsTreeOpen(false), []);

  useDismiss(section, isTreeOpen && !isStacked, handleDismiss);

  const installed = useMemo(
    () => installedAugments(progression, selected),
    [progression, selected],
  );

  const size = {
    "--columns": layout.columns,
    "--rows": layout.rows,
    "--peek-columns": AUGMENT_TREE_PEEK_COLUMNS,
  } as CSSProperties;

  return (
    <LoadoutSection
      ref={section}
      className={styles.section}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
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
      <div className={styles.augments} data-expanded={isTreeOpen} style={size}>
        <div className={styles.panel} />

        <div className={styles.peek} data-open={isTreeOpen}>
          <div className={styles.content} inert={!isTreeOpen}>
            <LoadoutAugmentsTree
              layout={layout}
              group={group}
              installed={installed}
              path={path}
              isOpen={!isStacked || isTreeOpen}
              hovered={hovered}
              onHover={setHovered}
              onToggle={onToggle}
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

        {group !== undefined && (
          <LoadoutAugmentsGroup
            group={group}
            selected={selected}
            hovered={hovered}
            onHover={setHovered}
            onToggle={onToggle}
          />
        )}
      </div>
    </LoadoutSection>
  );
}
