import type {
  CharacteristicRenderConfig,
  CharacteristicsGroup,
  LabelRenderConfig,
} from "../types/characteristics";

// The shown characteristics of a group, with the labels that head them
export function characteristicRows(
  { order }: CharacteristicsGroup,
  isShown: (config: CharacteristicRenderConfig) => boolean,
) {
  const rows: (CharacteristicRenderConfig | LabelRenderConfig)[] = [];
  // A label heads the indented rows after it, so it waits for one to be shown
  let label: LabelRenderConfig | null = null;

  for (const item of order) {
    if ("toy" in item) continue;

    if ("label" in item) {
      label = item;

      continue;
    }

    const shown = isShown(item);

    // Indented rows can sit under a characteristic too, which is left as just a
    // label when it isn't shown itself
    if (item.indent !== true) label = shown ? null : { label: item.name };

    if (!shown) continue;

    if (label !== null) {
      rows.push(label);
      label = null;
    }

    rows.push(item);
  }

  return rows;
}
