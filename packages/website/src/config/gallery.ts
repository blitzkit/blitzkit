import { AvatarCategory, GalleryGrade } from "@blitzkit/protos";
import type { Color } from "../ui/color";

// Keys into strings.gallery.grades
export const GALLERY_GRADE_KEYS = new Map([
  [GalleryGrade.GALLERY_GRADE_COMMON, "common"],
  [GalleryGrade.GALLERY_GRADE_RARE, "rare"],
  [GalleryGrade.GALLERY_GRADE_EPIC, "epic"],
  [GalleryGrade.GALLERY_GRADE_LEGENDARY, "legendary"],
] as const);

export const GALLERY_GRADE_COLORS = new Map<GalleryGrade, Color>([
  [GalleryGrade.GALLERY_GRADE_COMMON, "gray"],
  [GalleryGrade.GALLERY_GRADE_RARE, "blue"],
  [GalleryGrade.GALLERY_GRADE_EPIC, "purple"],
  [GalleryGrade.GALLERY_GRADE_LEGENDARY, "amber"],
]);

// Keys into strings.avatars.categories, in the game's avatar screen tab
// order
export const AVATAR_CATEGORY_KEYS = new Map([
  [AvatarCategory.AVATAR_CATEGORY_PREMIUM, "premium"],
  [AvatarCategory.AVATAR_CATEGORY_ACCUMULATIVE, "accumulative"],
  [AvatarCategory.AVATAR_CATEGORY_SPECIAL, "special"],
  [AvatarCategory.AVATAR_CATEGORY_OTHER, "other"],
  [AvatarCategory.AVATAR_CATEGORY_TEMPORARY, "temporary"],
] as const);

// How many of the highest tiers stack on a gallery card
export const GALLERY_CARD_MAX_LAYERS = 3;

// Twice the narrowest background card, --gallery-card-size in
// BackgroundSearchResults
export const BACKGROUND_THUMBNAIL_WIDTH = 2 ** 9;
