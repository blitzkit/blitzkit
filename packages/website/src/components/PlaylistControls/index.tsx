import { fisherYates } from "@blitzkit/core";
import { literalsArray } from "@blitzkit/i18n";
import {
  CaretDownIcon,
  ReloadIcon,
  ShuffleIcon,
  TrashIcon,
} from "@radix-ui/react-icons";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { usePlaylistGenerated } from "../../hooks/usePlaylistGenerated";
import { usePlaylistTracking } from "../../hooks/usePlaylistTracking";
import { useStrings } from "../../hooks/useStrings";
import { App } from "../../stores/app";
import { isPlaylistEntryPlayed, Playlist } from "../../stores/playlist";
import { Button } from "../Button";
import { DropdownMenu } from "../DropdownMenu";
import { Link } from "../Link";
import { Section } from "../Section";
import { Spinner } from "../Spinner";
import { Text } from "../Text";
import { WargamingLoginDialog } from "../WargamingLoginDialog";
import styles from "./index.module.css";

export const PlaylistControls = withLocale(withErrorWrapper(Content));

function Content() {
  const generated = usePlaylistGenerated();

  if (!generated) return null;

  return (
    <Section>
      <Controls />
    </Section>
  );
}

function Controls() {
  const strings = useStrings();
  const wargaming = App.use((state) => state.logins.wargaming);
  const tracking = wargaming !== undefined;

  usePlaylistTracking(tracking);

  return (
    <div className={styles.controls}>
      <div className={styles.buttons}>
        <Button
          variant="surface"
          color="red"
          onClick={() => {
            Playlist.mutate((draft) => {
              draft.list = undefined;
            });
          }}
        >
          <ReloadIcon />
          {strings.playlist.reset}
        </Button>

        <Button
          variant="surface"
          color="red"
          onClick={() => {
            Playlist.mutate((draft) => {
              draft.list = draft.list!.filter(
                (entry) => !isPlaylistEntryPlayed(entry),
              );
            });
          }}
        >
          <TrashIcon />
          {strings.playlist.remove_played}
        </Button>

        {tracking && (
          <DropdownMenu.Root modal={false}>
            <DropdownMenu.Trigger asChild>
              <Button variant="surface">
                {strings.playlist.sort.button}
                <CaretDownIcon />
              </Button>
            </DropdownMenu.Trigger>

            <DropdownMenu.Portal>
              <DropdownMenu.Content>
                <DropdownMenu.Item
                  onClick={() => {
                    Playlist.mutate((draft) => {
                      draft.list!.sort(
                        (a, b) =>
                          ((a.now ?? a.then)?.last ?? 0) -
                          ((b.now ?? b.then)?.last ?? 0),
                      );
                    });
                  }}
                >
                  {strings.playlist.sort.last_played}
                </DropdownMenu.Item>

                <DropdownMenu.Item
                  onClick={() => {
                    Playlist.mutate((draft) => {
                      draft.list!.sort(
                        (a, b) =>
                          ((a.now ?? a.then)?.battles ?? 0) -
                          ((b.now ?? b.then)?.battles ?? 0),
                      );
                    });
                  }}
                >
                  {strings.playlist.sort.least_played}
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}

        <Button
          variant="solid"
          onClick={() => {
            Playlist.mutate((draft) => {
              fisherYates(draft.list!);
            });
          }}
        >
          <ShuffleIcon />
          {strings.playlist.shuffle}
        </Button>
      </div>

      <div className={styles.tracking}>
        {tracking && <Spinner />}

        {tracking && <Text lowContrast>{strings.playlist.tracking}</Text>}

        {!tracking && (
          <Text lowContrast>
            {literalsArray(strings.playlist.sign_in.body, {
              link: (
                <WargamingLoginDialog key="link">
                  <Link>{strings.playlist.sign_in.link}</Link>
                </WargamingLoginDialog>
              ),
            })}
          </Text>
        )}
      </div>
    </div>
  );
}
