import { useMemo } from "react";
import { MODULE_COLORS, MODULE_KIND_NAMES } from "../../config/modules";
import { radixColorStep } from "../../core/blitzkit/radixColorStep";
import { useStrings } from "../../hooks/useStrings";
import { Tankopedia } from "../../stores/tankopedia";
import type { ModulesLegendItem } from "../../types/modules";
import { Text } from "../Text";
import styles from "./index.module.css";

export function TankopediaModulesLegendItems() {
  const strings = useStrings();
  const moduleKinds = Tankopedia.use((state) => state.moduleKinds);

  const items = useMemo(() => {
    const items: ModulesLegendItem[] = [];

    for (const [kind, color] of MODULE_COLORS) {
      if (moduleKinds.includes(kind)) {
        items.push({ ...color, kind });

        continue;
      }

      // a missing kind that closes a group hands its gap to the one above
      if (color.separator && items.length > 0) items.at(-1)!.separator = true;
    }

    return items;
  }, [moduleKinds]);

  return items.map(({ kind, scale, separator }) => (
    <div key={kind} className={styles.item} data-separator={separator}>
      <Text size="minor">
        {strings.tanks.modules[MODULE_KIND_NAMES.get(kind)!.blitzkit]}
      </Text>

      <div
        className={styles.swatch}
        style={{ background: radixColorStep(scale, 9) }}
      />
    </div>
  ));
}
