import { compositeStats } from "@blitzkit/core";
import { api } from "../../api/dynamic";
import type { BREAKDOWN_CONFIG } from "../../config/embeds";
import { awaitableAverageDefinitions } from "../../core/awaitables/averageDefinitions";
import { useEmbedStateCurry } from "../../stores/embedState/utilities";
import { BreakdownEmbedCard, BreakdownEmbedWrapper } from "../TanksEmbed";

const [tankDefinitions, averageDefinitions] = await Promise.all([
  api.tanks(),

  awaitableAverageDefinitions,
]);

const fakeCompositeStats = compositeStats(
  {
    battle_life_time: 5 * 50 * 60,
    battles: 50,
    capture_points: 5,
    damage_dealt: 3201 * 50,
    damage_received: 1093 * 50,
    dropped_capture_points: 40,
    frags: 99,
    frags8p: 0,
    hits: 50 * 13,
    losses: 20,
    max_frags: 7,
    max_xp: 1203,
    shots: 50 * 14,
    spotted: 50 * 1.5,
    survived_battles: 32,
    win_and_survived: 28,
    wins: 30,
    xp: 1230 * 50,
  },
  averageDefinitions.averages[7297].mu!,
);

export function EmbedBreakdownPreview() {
  const tanks = Object.values(tankDefinitions.tanks);
  const { useEmbedState } = useEmbedStateCurry<typeof BREAKDOWN_CONFIG>();

  return (
    <BreakdownEmbedWrapper>
      {useEmbedState("show_total") && (
        <BreakdownEmbedCard composite={fakeCompositeStats} tank={null} />
      )}

      {tanks.slice(0, useEmbedState("list_max_tanks")).map((tank) => (
        <BreakdownEmbedCard
          composite={fakeCompositeStats}
          key={tank.id}
          tank={tank}
        />
      ))}
    </BreakdownEmbedWrapper>
  );
}
