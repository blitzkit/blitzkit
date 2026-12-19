import { createDefaultEnvironment, type TankEnvironment } from "@blitzkit/core";
import { Soapstone } from "soapstone";
import { api } from "../api/dynamic";
import { resolveTankModules } from "../tankopedia/resolveTankModules";
import type { TankState } from "../tankopedia/tankState";
import { SortDirection } from "./tankopediaPersistent";
import type { RenderedCharacteristicName } from "../types/characteristics";
import type { DirectedSort } from "../types/directedSort";

export interface CompareMember {
  key: string;
  state: TankState;
}

export interface CompareEphemeral {
  environment: TankEnvironment;
  syncShells: boolean;
  members: CompareMember[];
  sorting: DirectedSort<RenderedCharacteristicName>;
}

const skills = await api.skills();

export const CompareEphemeral = new Soapstone<CompareEphemeral>({
  environment: createDefaultEnvironment(skills),
  syncShells: false,
  members: [],
  sorting: { by: null, direction: SortDirection.Descending },
});

// Picks the shell at the same slot on every member, where one exists
export function syncShellSlot(members: CompareMember[], slot: number) {
  for (const member of members) {
    const { gun } = resolveTankModules(member.state);
    const shell = gun.shells[slot];

    if (shell) member.state.shell = shell.id;
  }
}
