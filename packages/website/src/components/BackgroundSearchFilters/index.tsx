import { withLocale } from "../../hocs/withLocale";
import { BackgroundFilters } from "../../stores/backgroundFilters";
import { GalleryFilterBar } from "../GalleryFilterBar";

export const BackgroundSearchFilters = withLocale(Content);

function Content() {
  return <GalleryFilterBar filters={BackgroundFilters} />;
}
