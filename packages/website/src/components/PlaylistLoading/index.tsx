import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { usePlaylistGenerated } from "../../hooks/usePlaylistGenerated";
import { useStrings } from "../../hooks/useStrings";
import { Section } from "../Section";
import { Spinner } from "../Spinner";
import { Text } from "../Text";
import styles from "./index.module.css";

export const PlaylistLoading = withLocale(withErrorWrapper(Content));

function Content() {
  const strings = useStrings();
  const generated = usePlaylistGenerated();

  if (generated) return null;

  return (
    <Section className={styles.loading}>
      <Spinner />
      <Text lowContrast>{strings.playlist.loading}</Text>
    </Section>
  );
}
