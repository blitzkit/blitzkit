import { metaSortTanks } from "@blitzkit/core";
import { literals } from "@blitzkit/i18n/src/literals";
import type { TankDefinition } from "@blitzkit/protos";
import { uniq } from "lodash-es";
import { memo, useMemo } from "react";
import usePromise from "react-promise-suspense";
import type { Vector2Tuple } from "three";
import { api } from "../../api/dynamic";
import { CHARACTERISTICS } from "../../config/characteristics";
import { CHARACTERISTIC_RENDER_CONFIGS } from "../../config/characteristicsGroups";
import { filterTanks } from "../../core/blitzkit/filterTanks";
import { searchTanks } from "../../core/blitzkit/searchTanks";
import { withErrorWrapper } from "../../hocs/withErrorWrapper";
import { withLocale } from "../../hocs/withLocale";
import { useCharacteristicRenderer } from "../../hooks/useCharacteristicRenderer";
import { computeDefaultCharacteristics } from "../../hooks/useCharacteristics";
import { useLocale } from "../../hooks/useLocale";
import { useStrings } from "../../hooks/useStrings";
import { App } from "../../stores/app";
import { TankFilters } from "../../stores/tankFilters";
import {
  SortDirection,
  TankopediaPersistent,
} from "../../stores/tankopediaPersistent";
import { TankSort } from "../../stores/tankopediaSort";
import { shellCharacteristics } from "../../tankopedia/shellCharacteristics";
import { sortableCharacteristics } from "../../tankopedia/sortableCharacteristics";
import {
  CharacteristicType,
  type ComputedCharacteristics,
} from "../../types/characteristics";
import { Callout } from "../Callout";
import { ExperimentIcon } from "../ExperimentIcon";
import { IncrementalLoader } from "../IncrementalLoader";
import { Link } from "../Link";
import { TankCard } from "../TankCard";
import { TankCardWrapper } from "../TankCardWrapper";
import { TankSearchNoResults } from "../TankSearchNoResults";
import { Text } from "../Text";
import styles from "./index.module.css";

export type TankSearchResultsProps = {
  compact?: boolean;
  onSelect?: (tank: TankDefinition) => void;
  onSelectAll?: (tanks: TankDefinition[]) => void;
};

// TODO: across the project, remove "definitions"
const [gameDefinitions, tankDefinitions] = await Promise.all([
  api.game(),
  api.tanks(),
]);
const tankDefinitionsArray = Object.values(tankDefinitions.tanks);

// TODO: add compact mode
export const TankSearchResults = withErrorWrapper(
  withLocale(memo<TankSearchResultsProps>(Content)),
);

function Content({ onSelect, onSelectAll }: TankSearchResultsProps) {
  const strings = useStrings();
  const locale = useLocale();

  const wargaming = App.use((state) => state.logins.wargaming);

  const tankopediaSort = TankSort.use();
  const tankFilters = TankFilters.use();

  // a search sorts by relevance and narrows what's already filtered, so typing
  // doesn't filter again
  const { search } = tankFilters;
  const filters = {
    ...tankFilters,

    search: null,
  };
  const sortBy = search === null ? tankopediaSort.by : null;

  const shellSlot =
    tankopediaSort.by !== null && shellCharacteristics.has(tankopediaSort.by)
      ? tankopediaSort.shellSlot
      : 0;

  const defaultCharacteristics = useMemo(() => {
    const computed = new Map<number, ComputedCharacteristics>();

    for (const tank of tankDefinitionsArray) {
      const characteristics = computeDefaultCharacteristics(tank, shellSlot);

      if (characteristics === null) continue;

      computed.set(tank.id, characteristics);
    }

    return computed;
  }, [shellSlot]);

  const filtered = usePromise(
    async () => {
      let filtered = tankDefinitionsArray;

      if (sortBy !== null) {
        filtered = filtered.filter(
          (tank) => defaultCharacteristics.get(tank.id)?.has(sortBy) === true,
        );
      }

      return await filterTanks(filters, filtered, wargaming?.id);
    },
    // react-promise-suspense has awful type annotations
    [Content, filters, sortBy, shellSlot, wargaming?.id] as any,
  );

  const sorted = useMemo(() => {
    if (search !== null) return searchTanks(search, filtered);

    if (
      tankopediaSort.by === null ||
      !sortableCharacteristics.has(tankopediaSort.by)
    ) {
      const byMeta = metaSortTanks([...filtered], gameDefinitions);

      return tankopediaSort.direction === SortDirection.Ascending
        ? byMeta
        : byMeta.reverse();
    }

    const values = new Map<number, number | undefined>();
    const by = tankopediaSort.by;
    const characteristic = CHARACTERISTICS[by];

    for (const tank of filtered) {
      const computedCharacteristics = defaultCharacteristics.get(tank.id)!;
      if (!computedCharacteristics.has(by)) {
        values.set(tank.id, undefined);
        continue;
      }

      const value = computedCharacteristics.get(by);

      let sortValue: number | undefined;

      switch (characteristic.type) {
        case CharacteristicType.Number: {
          sortValue = value as number;

          break;
        }

        case CharacteristicType.Interval: {
          const [low, high] = value as Vector2Tuple;

          sortValue = (low + high) / 2;

          break;
        }

        case CharacteristicType.NumberList: {
          const values = value as number[];
          if (values.length === 0) {
            sortValue = undefined;
            break;
          }

          let sum = 0;

          for (const item of values) {
            sum += item;
          }

          sortValue = sum / values.length;

          break;
        }

        default:
          throw new Error(
            `Unsortable characteristic type ${characteristic.type}`,
          );
      }

      values.set(tank.id, sortValue);
    }

    const direction =
      tankopediaSort.direction === SortDirection.Ascending ? 1 : -1;

    return [...filtered].sort((a, b) => {
      const aValue = values.get(a.id);
      const bValue = values.get(b.id);

      if (aValue === undefined) return bValue === undefined ? 0 : 1;
      if (bValue === undefined) return -1;

      if (aValue === bValue) return 0;

      return (aValue < bValue ? -1 : 1) * direction;
    });
  }, [filtered, search, tankopediaSort]);

  const sortConfig =
    tankopediaSort.by !== null && sortableCharacteristics.has(tankopediaSort.by)
      ? tankopediaSort.by
      : undefined;

  const renderCharacteristic = useCharacteristicRenderer();

  const data = sorted.map((tank) => {
    const tankDefaultCharacteristics = defaultCharacteristics.get(tank.id);
    const shouldRenderDiscriminator =
      tankopediaSort.by !== null &&
      tankDefaultCharacteristics?.has(tankopediaSort.by) === true;

    return {
      key: `${tank.id}`,
      tank,
      discriminator: shouldRenderDiscriminator
        ? renderCharacteristic(
            tankDefaultCharacteristics!.get(tankopediaSort.by!)!,
            CHARACTERISTIC_RENDER_CONFIGS.get(tankopediaSort.by!)!,
          )
        : null,
      onTankSelect: onSelect,
    };
  });

  return (
    <div className={styles.container}>
      {sorted.length > 0 && (
        <div className={styles.label}>
          <Text lowContrast className={styles.count}>
            {sorted.length === 1
              ? strings.website.common.tank_search.count_singular
              : literals(strings.website.common.tank_search.count_plural, {
                  count: sorted.length.toLocaleString(locale),
                })}

            {sortConfig && (
              <>
                {" - "}
                {literals(strings.website.common.tank_search.sorting_by, {
                  name: (
                    strings.tanks.characteristics.items as Record<
                      string,
                      string
                    >
                  )[sortConfig],
                })}
                ,{" "}
                {
                  strings.website.common.tank_search.sort.direction[
                    tankopediaSort.direction
                  ]
                }
              </>
            )}

            {onSelectAll && (
              <>
                {" "}
                <Link
                  underline="always"
                  href="#"
                  onClick={(event) => {
                    event.preventDefault();
                    onSelectAll(sorted);
                    TankopediaPersistent.mutate((draft) => {
                      draft.recentlyViewed = uniq([
                        ...sorted.map(({ id }) => id),
                        ...draft.recentlyViewed,
                      ]).filter((id) => id in tankDefinitions.tanks);
                    });
                  }}
                >
                  {strings.website.common.tank_search.select_all}
                </Link>
              </>
            )}
          </Text>
        </div>
      )}

      {tankFilters.showTesting && !tankFilters.showNonTesting && (
        <div className={styles["test-warning"]}>
          <Callout color="amber" icon={<ExperimentIcon />}>
            {strings.website.common.warnings.test}
          </Callout>
        </div>
      )}

      <TankCardWrapper>
        <IncrementalLoader
          initial={2 ** 6}
          intermediate={2 ** 4}
          data={data}
          Component={TankCard}
        />
      </TankCardWrapper>

      {sorted.length === 0 && <TankSearchNoResults type="search" />}
    </div>
  );
}
