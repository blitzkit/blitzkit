import { useCallback, type RefObject } from "react";
import type { Group } from "three";
import { tankTransform } from "../core/blitzkit/tankTransform";
import { Tankopedia } from "../stores/tankopedia";
import { limitGunAim } from "../tankopedia/limitGunAim";
import { DuelSide } from "../types/duelSide";
import { useAimDrag } from "./useAimDrag";
import { useDuelModel } from "./useDuelModel";
import { useDuelModules } from "./useDuelModules";

function clearShot() {
  Tankopedia.mutate((draft) => {
    draft.shot = undefined;
    draft.highlightArmor = undefined;
  });
}

// Aims the protagonist, whose containers are placed by useTankTransform
export function useDuelAimDrag(
  turretContainer: RefObject<Group>,
  gunContainer: RefObject<Group>,
) {
  const model = useDuelModel(DuelSide.Protagonist);
  const { track, turret } = useDuelModules(DuelSide.Protagonist);

  const pose = useCallback(
    (pitch: number, yaw: number) =>
      tankTransform(model, track.id, turret.id, pitch, yaw),
    [model, track, turret],
  );

  return useAimDrag({
    turret: turretContainer,
    gun: gunContainer,
    pose,
    limit: limitGunAim,
    onStart: clearShot,
  });
}
