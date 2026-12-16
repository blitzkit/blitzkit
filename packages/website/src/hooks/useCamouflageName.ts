import { unwrapper } from "@blitzkit/i18n";
import type { Camouflage } from "@blitzkit/protos";
import { useCallback, useMemo } from "react";
import { Tankopedia } from "../stores/tankopedia";
import { useLocale } from "./useLocale";

// numbered skins carry their owner's number, which the viewer sets
export function useCamouflageName() {
  const locale = useLocale();
  const skinNumber = Tankopedia.use((state) => state.skinNumber);
  const unwrap = useMemo(() => unwrapper(locale), [locale]);

  return useCallback(
    (camouflage: Camouflage) =>
      unwrap(camouflage.name).replace("%(camo_num)", skinNumber).trim(),
    [unwrap, skinNumber],
  );
}
