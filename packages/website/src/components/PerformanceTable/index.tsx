import {
  type AverageDefinitionsAllStats,
  type TankDefinition,
} from "@blitzkit/protos";
import { memo, useMemo } from "react";
import { api } from "../../api/dynamic";
import {
  PERFORMANCE_STAT_NAMES,
  PERFORMANCE_STATS,
  type PerformanceEntry,
  type PerformanceStatName,
} from "../../config/performanceStats";
import { awaitableAverageDefinitions } from "../../core/awaitables/averageDefinitions";
import { awaitableDiscoveredIdsDefinitions } from "../../core/awaitables/discoveredIdsDefinitions";
import { useFilteredTanks } from "../../hooks/useFilteredTanks";
import { useIntersection } from "../../hooks/useIntersection";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { App } from "../../stores/app";
import { Performance } from "../../stores/performance";
import { TankFilters } from "../../stores/tankFilters";
import { SortDirection } from "../../stores/tankopediaPersistent";
import type { MaybeSkeletonComponentProps } from "../../types/maybeSkeletonComponentProps";
import { EmptyState } from "../EmptyState";
import { IncrementalLoader } from "../IncrementalLoader";
import { InlineSkeleton } from "../InlineSkeleton";
import { StickyTable } from "../StickyTable";
import { TableTankLink } from "../TableTankLink";
import { Table } from "../Table";
import { Text } from "../Text";
import styles from "./index.module.css";

const [tankDefinitions, averageDefinitions, discoveredIdsDefinitions] =
  await Promise.all([
    api.tanks(),
    awaitableAverageDefinitions,
    awaitableDiscoveredIdsDefinitions,
  ]);

// Only tanks with statistics can be listed
const tanksWithAverages = Object.values(tankDefinitions.tanks).filter(
  ({ id }) => id in averageDefinitions.averages,
);

// Samples only cover part of the discovered players, so player counts are scaled up to all of them
const exclusionRatio =
  discoveredIdsDefinitions.count / averageDefinitions.samples!.total;

interface PerformanceRow {
  tank: TankDefinition;
  entry: PerformanceEntry;
  values: Record<PerformanceStatName, number>;
}

function computeValues(entry: PerformanceEntry) {
  const values = {} as Record<PerformanceStatName, number>;

  for (const name of PERFORMANCE_STAT_NAMES) {
    values[name] = PERFORMANCE_STATS[name].value(entry);
  }

  return values;
}

export function PerformanceTable() {
  const strings = useStrings();
  const filters = TankFilters.use();
  const wargaming = App.use((state) => state.logins.wargaming);
  const filtered = useFilteredTanks(tanksWithAverages, filters, wargaming?.id);

  if (filtered.length === 0) {
    return (
      <EmptyState
        title={strings.performance.no_tanks.title}
        body={strings.performance.no_tanks.body}
      />
    );
  }

  return (
    <StickyTable fixedColumnWidths className={styles.table} head={<Head />}>
      <Body filtered={filtered} />
    </StickyTable>
  );
}

function Head() {
  return (
    <Table.Row>
      <Table.IconCorner />

      {PERFORMANCE_STAT_NAMES.map((name) => (
        <ColumnHeader key={name} name={name} />
      ))}
    </Table.Row>
  );
}

interface BodyProps {
  filtered: TankDefinition[];
}

// Owns sorting and period, so changing them never re-renders the head
function Body({ filtered }: BodyProps) {
  const sorting = Performance.use((state) => state.sorting);
  const period = Performance.use((state) => state.player_count_period);

  const rows = useMemo(
    () =>
      filtered.map((tank) => {
        const average = averageDefinitions.averages[tank.id];
        const entry = {
          stats: average.mu!,
          players: exclusionRatio * average.samples![period],
        } satisfies PerformanceEntry;

        return {
          tank,
          entry,
          values: computeValues(entry),
        } satisfies PerformanceRow;
      }),
    [filtered, period],
  );

  // Every tank's stats weighted by how many players it had in the period
  const total = useMemo(() => {
    const stats = {} as AverageDefinitionsAllStats;
    let samples = 0;

    for (const { tank } of rows) {
      const average = averageDefinitions.averages[tank.id];
      const weight = average.samples![period];

      samples += weight;

      for (const key in average.mu!) {
        const stat = key as keyof AverageDefinitionsAllStats;

        stats[stat] = (stats[stat] ?? 0) + weight * average.mu![stat];
      }
    }

    return computeValues({ stats, players: exclusionRatio * samples });
  }, [rows, period]);

  const sorted = useMemo(() => {
    const { by } = sorting;

    if (by === null) return rows;

    const direction = sorting.direction === SortDirection.Ascending ? 1 : -1;

    return [...rows].sort((a, b) => direction * (a.values[by] - b.values[by]));
  }, [rows, sorting]);

  const data = useMemo(
    () =>
      sorted.map((row) => ({
        key: `${row.tank.id}`,
        row,
        total,
      })),
    [sorted, total],
  );

  return (
    <Table.Body>
      <TotalRow total={total} />

      <IncrementalLoader
        initial={32}
        intermediate={8}
        data={data}
        Component={Row}
      />
    </Table.Body>
  );
}

interface TotalRowProps {
  total: Record<PerformanceStatName, number>;
}

function TotalRow({ total }: TotalRowProps) {
  const strings = useStrings();

  return (
    <Table.Row>
      <Table.RowHeader>{strings.performance.total}</Table.RowHeader>

      {PERFORMANCE_STAT_NAMES.map((name) => (
        <Table.Cell key={name}>
          <Value name={name} value={total[name]} />
        </Table.Cell>
      ))}
    </Table.Row>
  );
}

interface ColumnHeaderProps {
  name: PerformanceStatName;
}

function ColumnHeader({ name }: ColumnHeaderProps) {
  const strings = useStrings();
  const sorting = Performance.use((state) => state.sorting);

  return (
    <Table.ColumnHeaderSortable
      direction={sorting.by === name ? sorting.direction : undefined}
      onSort={() => {
        Performance.mutate((draft) => {
          const ascending =
            draft.sorting.by === name &&
            draft.sorting.direction === SortDirection.Descending;

          draft.sorting = {
            by: name,
            direction: ascending
              ? SortDirection.Ascending
              : SortDirection.Descending,
          };
        });
      }}
    >
      {strings.common.stats[name]}
    </Table.ColumnHeaderSortable>
  );
}

interface ValueProps {
  name: PerformanceStatName;
  value: number;
}

function Value({ name, value }: ValueProps) {
  const locale = useLocale();

  return (
    <Text className={styles.value}>
      {Number.isFinite(value)
        ? PERFORMANCE_STATS[name].format(value, locale)
        : "-"}
    </Text>
  );
}

interface RowProps {
  row: PerformanceRow;
  total: Record<PerformanceStatName, number>;
}

// Memoized so loading more rows leaves the loaded ones be
const Row = memo((props: MaybeSkeletonComponentProps<RowProps>) => {
  if (props.skeleton) {
    return <SkeletonRow onIntersection={props.onIntersection} />;
  }

  const { row, total } = props;

  return (
    <Table.Row>
      <TableTankLink tank={row.tank} />

      {PERFORMANCE_STAT_NAMES.map((name) => (
        <Table.CellRanked
          key={name}
          ranking={PERFORMANCE_STATS[name].ranking}
          value={row.values[name]}
          truth={total[name]}
        >
          <Value name={name} value={row.values[name]} />
        </Table.CellRanked>
      ))}
    </Table.Row>
  );
});

interface SkeletonRowProps {
  onIntersection?: () => void;
}

function SkeletonRow({ onIntersection }: SkeletonRowProps) {
  const row = useIntersection(onIntersection);

  return (
    <Table.Row ref={row}>
      <Table.RowHeader>
        <InlineSkeleton className={styles["tank-skeleton"]} />
      </Table.RowHeader>

      {PERFORMANCE_STAT_NAMES.map((name) => (
        <Table.Cell key={name}>
          <InlineSkeleton className={styles["value-skeleton"]} />
        </Table.Cell>
      ))}
    </Table.Row>
  );
}
