import type { TankDefinition } from "@blitzkit/protos";

// Everything a card shows, so the recents can paint before the tank definitions load
export interface RecentTank extends Pick<
  TankDefinition,
  "id" | "slug" | "name" | "nation" | "class" | "type"
> {}
