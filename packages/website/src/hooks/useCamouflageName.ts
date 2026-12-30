import { gameLiterals, unwrapper } from "@blitzkit/i18n";
import type { Camouflage } from "@blitzkit/protos";
import { useCallback, useMemo } from "react";
import { SKIN_NUMBER } from "../config/skinNumber";
import { useLocale } from "./useLocale";

// numbered skins carry their owner's number, for which BlitzKit shows its own
export function useCamouflageName() {
  const locale = useLocale();
  const unwrap = useMemo(() => unwrapper(locale), [locale]);

  return useCallback(
    (camouflage: Camouflage) =>
      gameLiterals(unwrap(camouflage.name), { camo_num: SKIN_NUMBER }),
    [unwrap],
  );
}
