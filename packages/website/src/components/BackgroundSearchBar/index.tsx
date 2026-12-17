import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { BackgroundFilters } from "../../stores/backgroundFilters";
import { BackgroundSort } from "../../stores/backgroundSort";
import { GallerySort } from "../GallerySort";
import { SearchBar } from "../SearchBar";

export const BackgroundSearchBar = withErrorWrapper(withLocale(Content));

function Content() {
  const strings = useStrings();

  return (
    <SearchBar
      filters={BackgroundFilters}
      placeholder={strings.backgrounds.search}
    >
      <GallerySort sort={BackgroundSort} />
    </SearchBar>
  );
}
