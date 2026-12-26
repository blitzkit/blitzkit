import { applyPitchYawLimits } from "../core/blitz/applyPitchYawLimits";
import { getCharacteristics } from "../hooks/useCharacteristics";
import { getDuelModels } from "../hooks/useDuelModels";
import { DuelSide } from "../types/duelSide";

// Keeps an aim, in radians, within what the protagonist's gun reaches with its
// loadout
export function limitGunAim(pitch: number, yaw: number) {
  const { turret, gun } = getDuelModels(DuelSide.Protagonist);
  const characteristics = getCharacteristics(DuelSide.Protagonist);

  return applyPitchYawLimits(
    pitch,
    yaw,
    gun.pitch!,
    turret.yaw,
    characteristics.get("_pitch_limit_down_bonus") as number,
    characteristics.get("_pitch_limit_up_bonus") as number,
  );
}
