import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { usePlaylistGenerated } from "../../hooks/usePlaylistGenerated";
import { useStrings } from "../../hooks/useStrings";
import { LoadingSection } from "../LoadingSection";
import styles from "./index.module.css";

export const PlaylistLoading = withLocale(withErrorWrapper(Content));

function Content() {
  const strings = useStrings();
  const generated = usePlaylistGenerated();

  if (generated) return null;

  return (
    <LoadingSection
      label={strings.playlist.loading}
      className={styles.loading}
    />
  );
}
