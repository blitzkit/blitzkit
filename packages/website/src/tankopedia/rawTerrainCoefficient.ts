import type { CharacteristicScript } from "../types/characteristics";
import { DuelSide } from "../types/duelSide";

export function rawTerrainCoefficient(
  resistance: number,
  passabilityAttribute: string,
  driverCoefficient: number,
  script: CharacteristicScript,
) {
  let passabilityFactor = 1;
  let terrainResistanceFactor = 1;

  script(DuelSide.Protagonist, "Grousers", (effect) => {
    passabilityFactor *=
      1 - (effect.bonusPercentage?.[passabilityAttribute] ?? 0) / 100;
  });

  script(DuelSide.Protagonist, "AttributesModifier", (effect) => {
    passabilityFactor *=
      1 - (effect.attributes?.[passabilityAttribute] ?? 0) / 100;
  });

  script(DuelSide.Protagonist, "AfterburnerAbility", (effect) => {
    terrainResistanceFactor *= effect.bonusValues?.terrainResistanceFactor ?? 1;
  });

  return (
    resistance * passabilityFactor * terrainResistanceFactor * driverCoefficient
  );
}
