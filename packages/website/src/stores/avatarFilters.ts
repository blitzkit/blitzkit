import type { AvatarCategory } from "@blitzkit/protos";
import { Soapstone } from "soapstone";
import type { GalleryFilters } from "../types/galleryFilters";

export interface AvatarFilters extends GalleryFilters {
  categories: AvatarCategory[];
}

export const AvatarFilters = new Soapstone<AvatarFilters>({
  search: null,
  grades: [],
  animated: false,
  categories: [],
});
