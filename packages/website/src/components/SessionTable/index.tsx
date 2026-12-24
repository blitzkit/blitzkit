import {
  compositeStats,
  deltaTankStats,
  formatCompositeStat,
  sumCompositeStats,
  type CompositeStats,
  type CompositeStatsKey,
} from "@blitzkit/core";
import type { TankDefinition } from "@blitzkit/protos";
import { useMemo } from "react";
import { api } from "../../api/dynamic";
import { awaitableAverageDefinitions } from "../../core/awaitables/averageDefinitions";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useSessionColumns } from "../../hooks/useSessionColumns";
import { useSessionStarted } from "../../hooks/useSessionStarted";
import { useSessionStats } from "../../hooks/useSessionStats";
import { useStrings } from "../../hooks/useStrings";
import { Session } from "../../stores/session";
import { EmptyState } from "../EmptyState";
import { LoadingSection } from "../LoadingSection";
import { Section } from "../Section";
import { StickyTable } from "../StickyTable";
import { Table } from "../Table";
import { TableTankLink } from "../TableTankLink";
import styles from "./index.module.css";

const [tankDefinitions, averageDefinitions] = await Promise.all([
  api.tanks(),
  awaitableAverageDefinitions,
]);

interface SessionRow {
  tank: TankDefinition;
  composite: CompositeStats;
}

export const SessionTable = withLocale(withErrorWrapper(Content));

function Content() {
  const strings = useStrings();
  const started = useSessionStarted();

  // Rendered by the server too, so a stored session shows a loader from the first paint until its stats land
  if (!started) {
    return (
      <LoadingSection
        label={strings.session.loading}
        className={styles.hydrating}
      />
    );
  }

  return <List />;
}

function List() {
  const strings = useStrings();
  const player = Session.use((state) => state.player!);
  const columns = useSessionColumns();
  const { stats: latest, hidden } = useSessionStats(player);

  const rows = useMemo(() => {
    if (latest === null) return null;

    return deltaTankStats(player.stats, latest)
      .sort((a, b) => b.last_battle_time - a.last_battle_time)
      .flatMap((entry) => {
        // WN8 needs the tank's averages, so tanks without them can't be listed
        if (
          !(entry.tank_id in tankDefinitions.tanks) ||
          !(entry.tank_id in averageDefinitions.averages)
        ) {
          return [];
        }

        const tank = tankDefinitions.tanks[entry.tank_id];
        const average = averageDefinitions.averages[entry.tank_id];
        const stats = {
          ...entry.all,

          battle_life_time: entry.battle_life_time,
        };
        const composite = compositeStats(stats, average.mu!);

        return [{ tank, composite } satisfies SessionRow];
      });
  }, [player.stats, latest]);

  const total = useMemo(
    () =>
      rows === null
        ? null
        : sumCompositeStats(rows.map(({ composite }) => composite)),
    [rows],
  );

  if (rows === null && hidden) {
    return (
      <Section>
        <EmptyState
          title={strings.session.no_cc.title}
          body={strings.session.no_cc.body}
        />
      </Section>
    );
  }

  if (rows === null) {
    return <LoadingSection label={strings.session.loading} />;
  }

  if (rows.length === 0) {
    return (
      <Section>
        <EmptyState
          title={strings.session.no_battles.title}
          body={strings.session.no_battles.body}
        />
      </Section>
    );
  }

  return (
    <Section wide>
      <StickyTable head={<Head columns={columns} />}>
        <Table.Body>
          <Table.Row>
            <Table.RowHeader>{strings.session.table.total}</Table.RowHeader>

            {columns.map((column) => (
              <Table.Cell key={column}>
                {formatCompositeStat(total![column], column, total!)}
              </Table.Cell>
            ))}
          </Table.Row>

          {rows.map((row) => (
            <Row key={row.tank.id} row={row} columns={columns} />
          ))}
        </Table.Body>
      </StickyTable>
    </Section>
  );
}

interface HeadProps {
  columns: CompositeStatsKey[];
}

function Head({ columns }: HeadProps) {
  const strings = useStrings();

  return (
    <Table.Row>
      <Table.IconCorner />

      {columns.map((column) => (
        <Table.ColumnHeader key={column}>
          {strings.common.composite_stats[column]}
        </Table.ColumnHeader>
      ))}
    </Table.Row>
  );
}

interface RowProps {
  row: SessionRow;
  columns: CompositeStatsKey[];
}

function Row({ row, columns }: RowProps) {
  return (
    <Table.Row>
      <TableTankLink tank={row.tank} />

      {columns.map((column) => (
        <Table.Cell key={column}>
          {formatCompositeStat(row.composite[column], column, row.composite)}
        </Table.Cell>
      ))}
    </Table.Row>
  );
}
