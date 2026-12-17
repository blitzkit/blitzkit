import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { BackgroundFilters } from "../../stores/backgroundFilters";
import { GalleryFilterBar } from "../GalleryFilterBar";

export const BackgroundSearchFilters = withErrorWrapper(withLocale(Content));

function Content() {
  return <GalleryFilterBar filters={BackgroundFilters} />;
}
