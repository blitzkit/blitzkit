import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { AvatarFilters } from "../../stores/avatarFilters";
import { AvatarSort } from "../../stores/avatarSort";
import { GallerySort } from "../GallerySort";
import { SearchBar } from "../SearchBar";

export const AvatarSearchBar = withErrorWrapper(withLocale(Content));

function Content() {
  const strings = useStrings();

  return (
    <SearchBar filters={AvatarFilters} placeholder={strings.avatars.search}>
      <GallerySort sort={AvatarSort} />
    </SearchBar>
  );
}
