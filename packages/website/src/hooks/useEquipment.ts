import { api } from "../api/dynamic";
import { Tankopedia } from "../stores/tankopedia";
import type { DuelSide } from "../types/duelSide";

const equipment = await api.equipment();
const tanks = await api.tanks();

export function useEquipment(side: DuelSide, id: number) {
  return Tankopedia.use((state) => {
    const { tank, equipment } = state.members[side];

    return hasEquipment(id, tanks.tanks[tank].equipment_preset, equipment);
  });
}

export function hasEquipment(
  id: number,
  _preset: string,
  applied: Record<number, number>,
) {
  const preset = equipment.presets[_preset];

  return preset.slots.some((slot, index) => {
    if (!(index in applied)) return false;

    const choice = applied[index];

    return slot.options[choice] === id;
  });
}
