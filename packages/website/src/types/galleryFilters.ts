import type { GalleryGrade } from "@blitzkit/protos";
import type { SearchFilters } from "./searchFilters";

export interface GalleryFilters extends SearchFilters {
  grades: GalleryGrade[];
  animated: boolean;
}
