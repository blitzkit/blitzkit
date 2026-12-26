import { ShellType, type ShellDefinition } from "@blitzkit/protos";
import { LARGE_HIGH_EXPLOSIVE_CALIBER } from "../config/largeHighExplosive";

export function isLargeHighExplosive({ type, caliber }: ShellDefinition) {
  return (
    type === ShellType.SHELL_TYPE_HE && caliber > LARGE_HIGH_EXPLOSIVE_CALIBER
  );
}
