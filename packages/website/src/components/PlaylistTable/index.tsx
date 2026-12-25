import {
  Cross2Icon,
  TriangleDownIcon,
  TriangleUpIcon,
} from "@radix-ui/react-icons";
import { memo, useMemo } from "react";
import { api } from "../../api/dynamic";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useLocale } from "../../hooks/useLocale";
import { usePlaylistGenerated } from "../../hooks/usePlaylistGenerated";
import { useStrings } from "../../hooks/useStrings";
import {
  isPlaylistEntryPlayed,
  Playlist,
  type PlaylistEntry,
  type PlaylistStats,
} from "../../stores/playlist";
import { Checkbox } from "../Checkbox";
import { EmptyState } from "../EmptyState";
import { IconButton } from "../IconButton";
import { Section } from "../Section";
import { StickyTable } from "../StickyTable";
import { Table } from "../Table";
import { TableTankLink } from "../TableTankLink";
import { Text } from "../Text";
import styles from "./index.module.css";

const tankDefinitions = await api.tanks();

const SECONDS_PER_DAY = 60 * 60 * 24;

// Tanks first played after the playlist was made start from nothing
const UNPLAYED_STATS = { battles: 0, wins: 0, last: 0 } satisfies PlaylistStats;

export const PlaylistTable = withLocale(withErrorWrapper(Content));

function Content() {
  const generated = usePlaylistGenerated();

  if (!generated) return null;

  return (
    <Section wide>
      <List />
    </Section>
  );
}

function List() {
  const strings = useStrings();
  // A saved playlist can hold tanks that have since left the game
  const list = Playlist.use((state) => state.list!).filter(
    ({ id }) => id in tankDefinitions.tanks,
  );

  if (list.length === 0) {
    return (
      <EmptyState
        title={strings.playlist.empty.title}
        body={strings.playlist.empty.body}
      />
    );
  }

  return (
    <StickyTable className={styles.table} head={<Head />}>
      <Table.Body>
        {list.map((entry, index) => (
          <Row key={entry.id} entry={entry} index={index} />
        ))}
      </Table.Body>
    </StickyTable>
  );
}

function Head() {
  const strings = useStrings();

  return (
    <Table.Row>
      <Table.ColumnHeader>{strings.playlist.table.index}</Table.ColumnHeader>
      <Table.ColumnHeader />
      <Table.ColumnHeader />
      <Table.Corner>{strings.playlist.table.tank}</Table.Corner>
      <Table.ColumnHeader align="end">
        {strings.playlist.table.wins}
      </Table.ColumnHeader>
      <Table.ColumnHeader align="end">
        {strings.playlist.table.battles}
      </Table.ColumnHeader>
      <Table.ColumnHeader align="end">
        {strings.playlist.table.last_played}
      </Table.ColumnHeader>
    </Table.Row>
  );
}

interface RowProps {
  entry: PlaylistEntry;
  index: number;
}

// Memoized so tracking updates only re-render the entries that changed
const Row = memo(({ entry, index }: RowProps) => {
  const strings = useStrings();
  const locale = useLocale();
  const tank = tankDefinitions.tanks[entry.id];
  const { then, now } = entry;
  const relativeTime = useMemo(
    () => new Intl.RelativeTimeFormat(locale, { numeric: "auto" }),
    [locale],
  );
  const start = then ?? UNPLAYED_STATS;
  const recorded = now !== undefined && now.battles !== start.battles;

  return (
    <Table.Row>
      <Table.Cell>
        <Text lowContrast>{index + 1}</Text>
      </Table.Cell>

      <Table.Cell>
        <div className={styles.played}>
          <Checkbox
            checked={isPlaylistEntryPlayed(entry)}
            onCheckedChange={(checked) => {
              Playlist.mutate((draft) => {
                draft.list!.find(({ id }) => id === entry.id)!.checked =
                  checked;
              });
            }}
          />
        </div>
      </Table.Cell>

      <Table.Cell>
        <IconButton
          variant="ghost"
          color="gray"
          size="minor"
          onClick={() => {
            Playlist.mutate((draft) => {
              draft.list = draft.list!.filter(({ id }) => id !== entry.id);
            });
          }}
        >
          <Cross2Icon />
        </IconButton>
      </Table.Cell>

      <TableTankLink tank={tank} />

      <Table.Cell align="end">
        {recorded && (
          <div className={styles.wins}>
            <Text color="jade" className={styles.delta}>
              <TriangleUpIcon />
              {now.wins - start.wins}
            </Text>

            <Text color="red" className={styles.delta}>
              <TriangleDownIcon />
              {now.battles - start.battles - (now.wins - start.wins)}
            </Text>
          </div>
        )}

        {!recorded && (
          <Text lowContrast>{strings.playlist.table.unrecorded}</Text>
        )}
      </Table.Cell>

      <Table.Cell align="end">
        {now !== undefined && now.battles}
        {now === undefined && (
          <Text lowContrast>{strings.playlist.table.unrecorded}</Text>
        )}
      </Table.Cell>

      <Table.Cell align="end">
        {now !== undefined &&
          now.last !== 0 &&
          relativeTime.format(
            Math.ceil((now.last - Date.now() / 1000) / SECONDS_PER_DAY),
            "day",
          )}
        {(now === undefined || now.last === 0) && (
          <Text lowContrast>{strings.playlist.table.unrecorded}</Text>
        )}
      </Table.Cell>
    </Table.Row>
  );
});
