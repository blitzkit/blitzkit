import { DuelSide } from "../types/duelSide";

// funny file
export const DUEL_OPPONENTS: Record<DuelSide, DuelSide> = {
  [DuelSide.Protagonist]: DuelSide.Antagonist,
  [DuelSide.Antagonist]: DuelSide.Protagonist,
};
