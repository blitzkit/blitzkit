import { isTankCompatible } from "@blitzkit/core";
import {
  GunDefinition,
  TankDefinition,
  TankInclusivityFilter,
} from "@blitzkit/protos";
import { useCallback } from "react";

export function useTankCompatibility(tank: TankDefinition, gun: GunDefinition) {
  return useCallback(
    (include?: TankInclusivityFilter[], exclude?: TankInclusivityFilter[]) =>
      isTankCompatible(tank, gun, include, exclude),
    [tank, gun],
  );
}
