import type { GalleryGroup } from "@blitzkit/protos";
import { useUnwrapper } from "./useUnwrapper";

// Compares the text in the current locale, since tiers can read the same under
// different string keys
export function useGalleryTitleShared(group: GalleryGroup) {
  const unwrap = useUnwrapper();

  const titles = new Set(
    group.items.map((item) =>
      item.title === undefined ? undefined : unwrap(item.title),
    ),
  );

  return titles.size === 1;
}
