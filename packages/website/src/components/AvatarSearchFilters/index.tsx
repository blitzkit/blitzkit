import { withLocale } from "../../hocs/withLocale";
import { AvatarFilters } from "../../stores/avatarFilters";
import { AvatarCategoryFilter } from "../AvatarCategoryFilter";
import { GalleryFilterBar } from "../GalleryFilterBar";

export const AvatarSearchFilters = withLocale(Content);

function Content() {
  return (
    <GalleryFilterBar filters={AvatarFilters}>
      <AvatarCategoryFilter />
    </GalleryFilterBar>
  );
}
