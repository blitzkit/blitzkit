import { Soapstone } from "soapstone";
import type { GalleryFilters } from "../types/galleryFilters";

export interface BackgroundFilters extends GalleryFilters {}

export const BackgroundFilters = new Soapstone<BackgroundFilters>({
  search: null,
  grades: [],
  animated: false,
});
