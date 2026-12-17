import {
  calculateCompositeStats,
  deltaTankStats,
  getTankStats,
  idToRegion,
  sumCompositeStats,
  type IndividualTankStats,
} from "@blitzkit/core";
import { ReloadIcon } from "@radix-ui/react-icons";
import { useEffect, useMemo, useState } from "react";
import { api } from "../../api/dynamic";
import type { BREAKDOWN_CONFIG } from "../../config/embeds";
import { awaitableAverageDefinitions } from "../../core/awaitables/averageDefinitions";
import { useStrings } from "../../hooks/useStrings";
import { EmbedBreakdown } from "../../stores/embedBreakdown";
import { useEmbedStateCurry } from "../../stores/embedState/utilities";
import { ContextMenu } from "../ContextMenu";
import { BreakdownEmbedCard, BreakdownEmbedWrapper } from "../TanksEmbed";

const [tankDefinitions, averageDefinitions] = await Promise.all([
  api.tanks(),

  awaitableAverageDefinitions,
]);

export function EmbedBreakdownRenderer() {
  const strings = useStrings();
  const { useEmbedState } = useEmbedStateCurry<typeof BREAKDOWN_CONFIG>();
  const params = new URLSearchParams(window.location.search);
  const id = Number(params.get("id"));
  const tankStatsA = EmbedBreakdown.use((state) => state[id] ?? []);
  const [tankStatsB, setTankStatsB] = useState<IndividualTankStats[]>([]);
  const diff = useMemo(
    () =>
      deltaTankStats(tankStatsA, tankStatsB).sort(
        (a, b) => b.last_battle_time - a.last_battle_time,
      ),
    [tankStatsB],
  );
  const compositeStats = diff
    .map((diff) => {
      const average = averageDefinitions.averages[diff.tank_id];

      if (average === undefined) return null;

      const compositeStats = calculateCompositeStats(
        { battle_life_time: diff.battle_life_time, ...diff.all },
        average.mu!,
      );

      return { id: diff.tank_id, compositeStats };
    })
    .filter((stats) => stats !== null);
  const sum = sumCompositeStats(
    compositeStats.map(({ compositeStats }) => compositeStats),
  );

  useEffect(() => {
    const interval = setInterval(async () => {
      const newB = await getTankStats(idToRegion(id), id);

      if (newB === null) return;

      setTankStatsB(newB);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger asChild>
        <BreakdownEmbedWrapper>
          {useEmbedState("show_total") && (
            <BreakdownEmbedCard composite={sum} tank={null} />
          )}

          {compositeStats
            .slice(0, useEmbedState("list_max_tanks"))
            .map(({ id, compositeStats }) => {
              const tank = tankDefinitions.tanks[id];

              return (
                <BreakdownEmbedCard
                  key={tank.id}
                  tank={tank}
                  composite={compositeStats}
                />
              );
            })}
        </BreakdownEmbedWrapper>
      </ContextMenu.Trigger>

      <ContextMenu.Portal>
        <ContextMenu.Content>
          <ContextMenu.Item
            data-accent="red"
            onSelect={async () => {
              const newA = await getTankStats(idToRegion(id), id);

              if (newA === null) return;

              EmbedBreakdown.mutate((draft) => {
                draft[id] = newA;
              });
            }}
          >
            {strings.embed.types.breakdown.reset}
            <ReloadIcon />
          </ContextMenu.Item>
        </ContextMenu.Content>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  );
}
