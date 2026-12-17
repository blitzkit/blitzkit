import type { EmbedPreviewControllerProps } from "../../pages/[...chunk_default]/[...locale]/embed/[embed]/_index";
import { EmbedState } from "../../stores/embedState";
import { EmbedColorInput } from "../EmbedColorInput";

export function EmbedControlColor({ configKey }: EmbedPreviewControllerProps) {
  const color = EmbedState.use((state) => state[configKey] as string);

  return (
    <EmbedColorInput
      value={color}
      onValueChange={(value) => {
        EmbedState.mutate((draft) => {
          draft[configKey] = value;
        });
      }}
    />
  );
}
