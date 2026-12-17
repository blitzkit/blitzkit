import { Soapstone } from "soapstone";
import type { GallerySort } from "../types/gallerySort";
import { GallerySortBy } from "../types/gallerySort";
import { SortDirection } from "./tankopediaPersistent";

export const BackgroundSort = new Soapstone<GallerySort>({
  by: GallerySortBy.DateAdded,
  direction: SortDirection.Descending,
});
