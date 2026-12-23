import type { CaseType } from "@blitzkit/core";
import type {
  GunDefinition,
  ShellType,
  TankClass,
  TankType,
} from "@blitzkit/protos";
import { Soapstone } from "soapstone";
import type { SearchFilters } from "../types/searchFilters";

export interface TankFilters extends SearchFilters {
  tiers: number[];
  nations: string[];
  classes: TankClass[];
  gameplayRoles: number[];
  types: TankType[];
  gunType: CaseType<GunDefinition>[];
  shells: [ShellType | null, ShellType | null, ShellType | null];
  consumables: number[];
  provisions: number[];
  abilities: number[];
  powers: number[];

  showTesting: boolean;
  showNonTesting: boolean;
  showOwned: boolean;
  showUnowned: boolean;
}

export const TankFilters = new Soapstone<TankFilters>({
  tiers: [],
  nations: [],
  classes: [],
  gameplayRoles: [],
  types: [],
  search: null,
  gunType: [],
  shells: [null, null, null],
  consumables: [],
  provisions: [],
  abilities: [],
  powers: [],

  showTesting: false,
  showNonTesting: false,
  showOwned: false,
  showUnowned: false,
});
