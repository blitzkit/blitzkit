import type { RadixScale } from "../../ui/color";

// steps count from 1 and are keyed with the color's name, like mauve9
export function radixColorStep(scale: RadixScale, step: number) {
  return Object.values(scale)[step - 1];
}
