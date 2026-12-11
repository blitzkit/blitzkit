import { alias } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n/src/literals";
import {
  CaretLeftIcon,
  CaretRightIcon,
  CaretSortIcon,
} from "@radix-ui/react-icons";
import { useMemo } from "react";
import { characteristicsGroups } from "../../config/characteristicsGroups";
import { compareInsertionMarker } from "../../config/compare";
import { computeCharacteristics } from "../../hooks/useCharacteristics";
import { withLocale } from "../../hocs/withLocale";
import { useStrings } from "../../hooks/useStrings";
import { useUnwrapper } from "../../hooks/useUnwrapper";
import {
  CompareEphemeral,
  syncShellSlot,
  type CompareMember,
} from "../../stores/compareEphemeral";
import { ComparePersistent } from "../../stores/comparePersistent";
import { SortDirection } from "../../stores/tankopediaPersistent";
import { rankingValue } from "../../tankopedia/calculateRankings";
import { resolveTankModules } from "../../tankopedia/resolveTankModules";
import {
  type CharacteristicName,
  type CharacteristicRenderConfig,
  type ComputedCharacteristics,
  type LabelRenderConfig,
} from "../../types/characteristics";
import { CharacteristicValue } from "../CharacteristicValue";
import { CompareEnvironment } from "../CompareEnvironment";
import { CompareLoadout } from "../CompareLoadout";
import { CompareTankCard } from "../CompareTankCard";
import { EmptyState } from "../EmptyState";
import { IconButton } from "../IconButton";
import { InsertionMarker } from "../InsertionMarker";
import { LazyImage } from "../LazyImage";
import { StickyTable } from "../StickyTable";
import { Table } from "../Table";
import { Text } from "../Text";
import { Tooltip } from "../Tooltip";
import styles from "./index.module.css";

// Removes one occurrence of each excluded id, keeping other tanks' duplicates
function without(ids: number[], excluded: number[]) {
  const remaining = [...ids];

  for (const id of excluded) {
    remaining.splice(remaining.indexOf(id), 1);
  }

  return remaining;
}

// The table of members, or an empty state when there are none
export const CompareTable = withLocale(Content);

function Content() {
  const strings = useStrings();
  const members = CompareEphemeral.useDeferred(
    (state) => state.members,
    CompareEphemeral.initial.members,
  );
  const environment = CompareEphemeral.use((state) => state.environment);

  // Other tanks' consumables and provisions can reduce a tank's damage, so each
  // tank is computed against a synthetic opponent carrying all of theirs
  const characteristics = useMemo(() => {
    const allConsumables = members.flatMap(({ state }) => state.consumables);
    const allProvisions = members.flatMap(({ state }) => state.provisions);

    return members.map((member) => {
      const antagonist = {
        ...member.state,
        consumables: without(allConsumables, member.state.consumables),
        provisions: without(allProvisions, member.state.provisions),
      };

      return computeCharacteristics(
        {
          protagonist: member.state,
          antagonist: members.length > 1 ? antagonist : member.state,
        },
        environment,
      );
    });
  }, [members, environment]);

  const columns = useMemo(
    () => ["row-headers", ...members.map(({ key }) => key)],
    [members],
  );

  if (members.length === 0) {
    return (
      <EmptyState
        title={strings.compare.no_tanks.title}
        body={strings.compare.no_tanks.body}
      />
    );
  }

  return (
    <>
      <StickyTable
        className={styles.table}
        columns={columns}
        head={
          <Table.Row>
            <Table.IconCorner />

            {members.map(({ key, state }, index) => (
              <CompareTankCard
                key={key}
                index={index}
                tank={resolveTankModules(state).tank}
              />
            ))}
          </Table.Row>
        }
      >
        <Table.Body>
          <Table.Row>
            <Table.RowHeader>
              <CompareEnvironment />
            </Table.RowHeader>

            {members.map((member, index) => (
              <LoadoutCell key={member.key} index={index} />
            ))}
          </Table.Row>
        </Table.Body>

        {characteristicsGroups.map((group) => (
          <Group
            key={group.name}
            group={group}
            characteristics={characteristics}
          />
        ))}
      </StickyTable>

      <InsertionMarker ref={compareInsertionMarker} />
    </>
  );
}

interface LoadoutCellProps {
  index: number;
}

function LoadoutCell({ index }: LoadoutCellProps) {
  return (
    <Table.Cell className={styles.loadout}>
      <CompareLoadout index={index} />
    </Table.Cell>
  );
}

interface ShellSwitcherProps {
  member: CompareMember;
  index: number;
}

function ShellSwitcher({ member, index }: ShellSwitcherProps) {
  const unwrap = useUnwrapper();
  const { gun, shell } = resolveTankModules(member.state);

  return (
    <div className={styles.shells}>
      {gun.shells.map((candidate, shellIndex) => {
        const isSelected = candidate.id === shell.id;
        const name = unwrap(candidate.name!);

        return (
          <Tooltip key={candidate.id} tooltip={name}>
            <IconButton
              size="minor"
              color={isSelected ? undefined : "gray"}
              variant={isSelected ? "surface" : "soft"}
              parentListChild="horizontal"
              onClick={() => {
                CompareEphemeral.mutate((draft) => {
                  if (draft.syncShells) {
                    syncShellSlot(draft.members, shellIndex);
                  } else {
                    draft.members[index].state.shell = candidate.id;
                  }

                  draft.sorting.by = null;
                });
              }}
            >
              <LazyImage
                alt={name}
                src={alias("api", `icons/shells/${candidate.icon}.webp`)}
              />
            </IconButton>
          </Tooltip>
        );
      })}
    </div>
  );
}

type GroupRow = CharacteristicRenderConfig | LabelRenderConfig;

interface GroupProps {
  group: (typeof characteristicsGroups)[number];
  characteristics: ComputedCharacteristics[];
}

function Group({ group, characteristics }: GroupProps) {
  const strings = useStrings();
  const members = CompareEphemeral.use((state) => state.members);
  // A lone tank still shows its values; otherwise rows need two tanks to compare
  const minimumPresent = Math.min(2, characteristics.length);
  const rows: GroupRow[] = [];
  // A label heads the indented rows after it, so it waits for one to be shown
  let label: LabelRenderConfig | null = null;

  for (const item of group.order) {
    if ("toy" in item) continue;

    if ("label" in item) {
      label = item;
      continue;
    }

    if (item.indent !== true) label = null;

    const present = characteristics.filter((computed) =>
      computed.has(item.name),
    ).length;

    if (present < minimumPresent) continue;

    if (label !== null) {
      rows.push(label);
      label = null;
    }

    rows.push(item);
  }

  if (rows.length === 0) return null;

  const title = (
    strings.tanks.characteristics.titles as Record<string, string>
  )[group.name];

  return (
    <Table.Body>
      <Table.Row>
        <Table.GroupTitle
          className={styles["heading-cell"]}
          colSpan={group.shells ? undefined : characteristics.length + 1}
        >
          <span className={styles.heading}>{title}</span>
        </Table.GroupTitle>

        {group.shells &&
          members.map((member, index) => (
            <Table.GroupCell key={member.key} className={styles["shell-cell"]}>
              <ShellSwitcher member={member} index={index} />
            </Table.GroupCell>
          ))}
      </Table.Row>

      {rows.map((row) =>
        "label" in row ? (
          <LabelRow key={`label:${row.label}`} label={row.label} />
        ) : (
          <Row key={row.name} config={row} characteristics={characteristics} />
        ),
      )}
    </Table.Body>
  );
}

interface LabelRowProps {
  label: LabelRenderConfig["label"];
}

function LabelRow({ label }: LabelRowProps) {
  const strings = useStrings();
  const members = CompareEphemeral.use((state) => state.members);

  return (
    <Table.Row>
      <Table.RowHeader className={styles["heading-cell"]}>
        <Text lowContrast className={styles.heading}>
          {
            (strings.tanks.characteristics.items as Record<string, string>)[
              label
            ]
          }
        </Text>
      </Table.RowHeader>

      {members.map((member) => (
        <Table.Cell key={member.key} />
      ))}
    </Table.Row>
  );
}

interface RowProps {
  config: CharacteristicRenderConfig;
  characteristics: ComputedCharacteristics[];
}

function Row({ config, characteristics }: RowProps) {
  const strings = useStrings();
  const sorting = CompareEphemeral.use((state) => state.sorting);
  const deltaMode = ComparePersistent.use((state) => state.deltaMode);
  const members = CompareEphemeral.use((state) => state.members);

  const values = characteristics.map((computed) =>
    rankingValue(config.name, computed.get(config.name)),
  );
  const truth = values[0];
  const isSorted = sorting.by === config.name;
  const label = (strings.tanks.characteristics.items as Record<string, string>)[
    config.name
  ];

  return (
    <Table.Row>
      <Table.RowHeader>
        <div className={styles.label} data-indent={config.indent}>
          <IconButton
            variant="ghost"
            size="minor"
            color={isSorted ? undefined : "gray"}
            onClick={() => sort(config.name, values, members)}
          >
            {!isSorted && <CaretSortIcon className={styles.sort} />}
            {isSorted && sorting.direction === SortDirection.Ascending && (
              <CaretRightIcon />
            )}
            {isSorted && sorting.direction === SortDirection.Descending && (
              <CaretLeftIcon />
            )}
          </IconButton>

          <Text className={styles.name}>{label}</Text>

          {config.units !== undefined && (
            <Text lowContrast size="minor">
              {literals(strings.units[config.units], { value: "" })}
            </Text>
          )}
        </div>
      </Table.RowHeader>

      {characteristics.map((computed, index) => {
        const value = values[index];
        const output = computed.get(config.name);
        const delta =
          value !== undefined && truth !== undefined ? value - truth : 0;

        return (
          <Table.CellRanked
            key={members[index].key}
            align="end"
            ranking={config.ranking}
            value={value}
            truth={truth}
          >
            <div className={styles.value}>
              {output && (
                <CharacteristicValue
                  config={config}
                  value={output}
                  units={false}
                />
              )}

              {delta !== 0 && Number.isFinite(delta) && (
                <>
                  {deltaMode === "absolute" && (
                    <Text lowContrast size="minor">
                      ({delta > 0 ? "+" : ""}
                      {Number(delta.toFixed(config.decimals ?? 2))})
                    </Text>
                  )}

                  {deltaMode === "percentage" && truth !== 0 && (
                    <Text lowContrast size="minor">
                      ({delta > 0 ? "+" : ""}
                      {Math.round((delta / Math.abs(truth!)) * 100)}%)
                    </Text>
                  )}
                </>
              )}
            </div>
          </Table.CellRanked>
        );
      })}
    </Table.Row>
  );
}

function sort(
  name: CharacteristicName,
  values: (number | undefined)[],
  members: CompareMember[],
) {
  const byKey = new Map(members.map(({ key }, index) => [key, values[index]]));

  CompareEphemeral.mutate((draft) => {
    const ascending =
      draft.sorting?.by === name &&
      draft.sorting.direction === SortDirection.Descending;

    // Missing values always sink to the end
    draft.members.sort((a, b) => {
      const valueA = byKey.get(a.key);
      const valueB = byKey.get(b.key);

      if (valueA === undefined && valueB === undefined) return 0;
      if (valueA === undefined) return 1;
      if (valueB === undefined) return -1;

      return ascending ? valueA - valueB : valueB - valueA;
    });

    draft.sorting = {
      by: name,
      direction: ascending ? SortDirection.Ascending : SortDirection.Descending,
    };
  });
}
