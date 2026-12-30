import { SHEET_MEDIA } from "../config/sheet";

export function isSheet() {
  return matchMedia(SHEET_MEDIA).matches;
}
