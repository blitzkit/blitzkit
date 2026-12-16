import { invalidate } from "@react-three/fiber";
import { useEffect } from "react";
import { api } from "../api/dynamic";
import { processNumberPlate } from "../core/blitzkit/numberPlates";
import { sceneChangeEvent } from "../core/three/sceneChange";
import { Tankopedia } from "../stores/tankopedia";
import type { Skin } from "./useSkin";

const camouflageDefinitions = await api.camouflages();

// SCustomEntityUtils::ApplySlotItems fills every slot item's plates with the
// tank's number, which only skins that allow one give it
export function useNumberPlates(skins: Skin[]) {
  const skin = Tankopedia.use((state) => state.loaders.skin.loaded);
  const skinNumber = Tankopedia.use((state) => state.skinNumber);

  useEffect(() => {
    const plateString =
      skin !== undefined &&
      camouflageDefinitions.camouflages[skin].skin_number_allowed
        ? skinNumber
        : "";

    for (const { parts } of skins) {
      for (const objects of parts.values()) {
        for (const object of objects) {
          object.traverse((plate) => {
            if (plate.userData.numberPlate !== undefined) {
              processNumberPlate(plate, plateString);
            }
          });
        }
      }
    }

    invalidate();
    sceneChangeEvent.dispatch();
  }, [skins, skin, skinNumber]);
}
