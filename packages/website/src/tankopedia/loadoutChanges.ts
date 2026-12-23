import type { TankEnvironment } from "@blitzkit/core";
import type { TankDefinition, Unlock } from "@blitzkit/protos";
import { produce } from "immer";
import { DuelSide } from "../types/duelSide";
import type { LoadoutChange } from "../types/loadoutDuel";
import { resolveTankModules } from "./resolveTankModules";
import { selectModule } from "./selectModule";
import type { TankState } from "./tankState";

export function compareStates(before: TankState, after: TankState) {
  return {
    before: { members: { [DuelSide.Protagonist]: before } },
    after: { members: { [DuelSide.Protagonist]: after } },
  } satisfies LoadoutChange;
}

// Items are compared against their absence, installed or not
export function compareItem(
  state: TankState,
  kind: "consumables" | "provisions",
  id: number,
) {
  const without = state[kind].filter((other) => other !== id);

  return compareStates(
    { ...state, [kind]: without },
    { ...state, [kind]: [...without, id] },
  );
}

// Compared against an empty slot, even when the other option is installed
export function compareEquipment(
  state: TankState,
  slot: number,
  option: number,
) {
  const without = produce(state, (draft) => {
    delete draft.equipment[slot];
  });
  const equipped = produce(state, (draft) => {
    draft.equipment[slot] = option;
  });

  return compareStates(without, equipped);
}

// Changing guns goes back to the first shell, so the same slot is kept here to
// not compare different kinds of shells
export function compareModule(
  state: TankState,
  tank: TankDefinition,
  unlock: Unlock,
) {
  const { gun } = resolveTankModules(state);
  const slot = gun.shells.findIndex(({ id }) => id === state.shell);
  const selected = produce(state, (draft) => {
    selectModule(draft, tank, unlock);
  });
  const { shells } = resolveTankModules(selected).gun;
  const shell = slot in shells ? shells[slot].id : selected.shell;

  return compareStates(state, { ...selected, shell });
}

// Skills are compared against not being trained at all
export function compareSkill(
  environment: TankEnvironment,
  skill: string,
  level: number,
) {
  const untrained = produce(environment, (draft) => {
    draft.skills[skill] = 0;
  });
  const trained = produce(environment, (draft) => {
    draft.skills[skill] = level;
  });

  return {
    before: { environment: untrained },
    after: { environment: trained },
  } satisfies LoadoutChange;
}
