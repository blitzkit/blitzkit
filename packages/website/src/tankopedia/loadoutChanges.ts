import type { TankDefinition, Unlock } from "@blitzkit/protos";
import { produce } from "immer";
import type { LoadoutChange } from "../types/loadoutDuel";
import { resolveTankModules } from "./resolveTankModules";
import { selectModule } from "./selectModule";
import type { TankState } from "./tankState";

// An installed item is compared against its absence, any other against the
// loadout as it is
export function compareItem(
  state: TankState,
  kind: "consumables" | "provisions",
  id: number,
) {
  const without = state[kind].filter((other) => other !== id);

  return {
    before: { ...state, [kind]: without },
    after: { ...state, [kind]: [...without, id] },
  } satisfies LoadoutChange;
}

export function compareEquipment(
  state: TankState,
  slot: number,
  option: number,
) {
  let before = state;

  if (state.equipment[slot] === option) {
    before = produce(state, (draft) => {
      delete draft.equipment[slot];
    });
  }

  return {
    before,
    after: { ...state, equipment: { ...state.equipment, [slot]: option } },
  } satisfies LoadoutChange;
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
  const after = produce(state, (draft) => {
    selectModule(draft, tank, unlock);
  });
  const { shells } = resolveTankModules(after).gun;

  return {
    before: state,
    after: slot in shells ? { ...after, shell: shells[slot].id } : after,
  } satisfies LoadoutChange;
}
