import type { AugmentProgression } from "@blitzkit/protos";
import { useMemo, useState, type CSSProperties } from "react";
import { useStrings } from "../../hooks/useStrings";
import { augmentPath, installedAugments } from "../../tankopedia/augments";
import { layoutAugmentTree } from "../../tankopedia/augmentTreeLayout";
import { LoadoutAugmentsGroup } from "../LoadoutAugmentsGroup";
import { LoadoutAugmentsTree } from "../LoadoutAugmentsTree";
import { LoadoutExtremes } from "../LoadoutExtremes";
import { LoadoutSection } from "../LoadoutSection";
import styles from "./index.module.css";

interface LoadoutAugmentsProps {
  progression: AugmentProgression;
  selected: number[];
  onToggle: (id: number) => void;
  onStock: () => void;
  onMaximize: () => void;
}

export function LoadoutAugments({
  progression,
  selected,
  onToggle,
  onStock,
  onMaximize,
}: LoadoutAugmentsProps) {
  const strings = useStrings();
  const [hovered, setHovered] = useState<number>();
  const layout = useMemo(() => layoutAugmentTree(progression), [progression]);
  const path = useMemo(
    () =>
      hovered === undefined ? undefined : augmentPath(progression, hovered),
    [progression, hovered],
  );
  const installed = useMemo(
    () => installedAugments(progression, selected),
    [progression, selected],
  );

  return (
    <LoadoutSection
      title={strings.tanks.loadout.augments}
      actions={<LoadoutExtremes onStock={onStock} onMaximize={onMaximize} />}
    >
      <div className={styles.augments}>
        <div className={styles.content}>
          <div
            className={styles.tree}
            style={{ "--rows": layout.rows } as CSSProperties}
          >
            <LoadoutAugmentsTree
              layout={layout}
              group={progression.group}
              installed={installed}
              path={path}
              hovered={hovered}
              onHover={setHovered}
              onToggle={onToggle}
            />
          </div>

          {progression.group !== undefined && (
            <LoadoutAugmentsGroup
              group={progression.group}
              selected={selected}
              hovered={hovered}
              onHover={setHovered}
              onToggle={onToggle}
            />
          )}
        </div>
      </div>
    </LoadoutSection>
  );
}
