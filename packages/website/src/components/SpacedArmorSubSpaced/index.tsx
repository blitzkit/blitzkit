import { isExplosive } from "@blitzkit/core";
import { useEffect, useMemo } from "react";
import { AdditiveBlending, MeshBasicMaterial, ShaderMaterial } from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import type { ArmorPlate } from "../../hooks/useArmorPlates";
import { getCharacteristics } from "../../hooks/useCharacteristics";
import { usePlateItems } from "../../hooks/usePlateItems";
import { Tankopedia } from "../../stores/tankopedia";
import { duelShell } from "../../tankopedia/duelShell";
import { DuelSide } from "../../types/duelSide";
import { Batch } from "../Batch";
import fragmentShader from "./shaders/fragment.glsl?raw";
import vertexShader from "./shaders/vertex.glsl?raw";

interface SpacedArmorSubSpacedProps {
  plates: ArmorPlate[];
}

const depthWriteMaterial = new MeshBasicMaterial({
  depthWrite: true,
  colorWrite: false,
});

export function SpacedArmorSubSpaced({ plates }: SpacedArmorSubSpacedProps) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        fragmentShader,
        vertexShader,

        depthTest: true,
        depthWrite: false,
        blending: AdditiveBlending,

        uniforms: {
          thicknessCoefficient: { value: null },
          penetration: { value: null },
          caliber: { value: null },
          ricochet: { value: null },
          normalization: { value: null },
        },
      }),
    [],
  );

  useEffect(() => {
    function handleShellChange() {
      const shell = duelShell();

      material.uniforms.caliber.value = shell.caliber;
      material.uniforms.ricochet.value = degToRad(
        isExplosive(shell.type) ? 90 : shell.ricochet!,
      );
      material.uniforms.normalization.value = degToRad(
        shell.normalization ?? 0,
      );

      handleAntagonistEquipmentChange();
    }
    function handleProtagonistEquipmentChange() {
      material.uniforms.thicknessCoefficient.value = getCharacteristics(
        DuelSide.Protagonist,
      ).get("_armor_thickness_coefficient");
    }
    function handleAntagonistEquipmentChange() {
      material.uniforms.penetration.value = getCharacteristics(
        DuelSide.Antagonist,
      ).get("penetration");
    }

    handleShellChange();
    handleProtagonistEquipmentChange();

    const unsubscribes = [
      Tankopedia.on(
        (state) => state.members[DuelSide.Antagonist].shell,
        handleShellChange,
      ),
      Tankopedia.on((state) => state.customShell, handleShellChange),
      Tankopedia.on(
        (state) => state.members[DuelSide.Antagonist].augments,
        handleShellChange,
      ),
      Tankopedia.on(
        (state) => state.members[DuelSide.Protagonist].equipment,
        () => {
          handleProtagonistEquipmentChange();
          handleAntagonistEquipmentChange();
        },
      ),
      Tankopedia.on(
        (state) => state.members[DuelSide.Protagonist].augments,
        handleProtagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.members[DuelSide.Antagonist].equipment,
        handleAntagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.environment.equalize,
        () => {
          handleProtagonistEquipmentChange();
          handleAntagonistEquipmentChange();
        },
      ),
    ];

    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, [material]);

  const items = usePlateItems(plates);

  return (
    <>
      <Batch items={items} material={material} renderOrder={2} />
      <Batch items={items} material={depthWriteMaterial} renderOrder={5} />
    </>
  );
}
