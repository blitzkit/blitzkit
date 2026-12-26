import type { TankState } from "../tankopedia/tankState";
import type { DuelSide } from "./duelSide";

export type DuelMembers = Record<DuelSide, TankState>;
