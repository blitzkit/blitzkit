import type { DirectedSort } from "./directedSort";

// Values are keys into strings.gallery.sort
export enum GallerySortBy {
  DateAdded = "date_added",
  Alphabetical = "alphabetical",
}

export type GallerySort = DirectedSort<GallerySortBy>;
