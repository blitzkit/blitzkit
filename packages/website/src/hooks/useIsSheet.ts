import { useSyncExternalStore } from "react";
import { SHEET_MEDIA } from "../config/sheet";
import { isSheet } from "../core/isSheet";

function subscribe(onChange: () => void) {
  const media = matchMedia(SHEET_MEDIA);

  media.addEventListener("change", onChange);

  return () => media.removeEventListener("change", onChange);
}

function getServerSnapshot() {
  return false;
}

export function useIsSheet() {
  const sheet = useSyncExternalStore(subscribe, isSheet, getServerSnapshot);

  return sheet;
}
