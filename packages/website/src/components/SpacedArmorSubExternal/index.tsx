import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  MeshBasicMaterial,
  Plane,
  ShaderMaterial,
} from "three";
import type { ArmorPlate } from "../../hooks/useArmorPlates";
import { getCharacteristics } from "../../hooks/useCharacteristics";
import { usePlateItems } from "../../hooks/usePlateItems";
import { Tankopedia } from "../../stores/tankopedia";
import { DuelSide } from "../../types/duelSide";
import { Batch } from "../Batch";
import fragmentShader from "./shaders/fragment.glsl?raw";
import vertexShader from "./shaders/vertex.glsl?raw";

interface SpacedArmorSubExternalProps {
  plates: ArmorPlate[];
  thickness: number;
  clip?: Plane;
}

export function SpacedArmorSubExternal({
  plates,
  thickness,
  clip,
}: SpacedArmorSubExternalProps) {
  const excludeMaterial = useMemo(
    () =>
      new MeshBasicMaterial({
        colorWrite: false,
        depthTest: true,
        depthWrite: true,
        ...(clip ? { clippingPlanes: [clip] } : {}),
      }),
    [clip],
  );
  const material = useMemo(
    () =>
      new ShaderMaterial({
        fragmentShader,
        vertexShader,

        depthTest: true,
        depthWrite: false,
        blending: AdditiveBlending,
        clipping: clip !== undefined,
        ...(clip ? { clippingPlanes: [clip] } : {}),

        uniforms: {
          thickness: { value: null },
          penetration: { value: null },
        },
      }),
    [clip],
  );

  useEffect(() => {
    function handleProtagonistEquipmentChange() {
      const characteristics = getCharacteristics(DuelSide.Protagonist);

      material.uniforms.thickness.value =
        thickness *
        (characteristics.get("_armor_thickness_coefficient") as number);
    }
    function handleAntagonistEquipmentChange() {
      material.uniforms.penetration.value = getCharacteristics(
        DuelSide.Antagonist,
      ).get("penetration");
    }

    handleProtagonistEquipmentChange();
    handleAntagonistEquipmentChange();

    const unsubscribes = [
      Tankopedia.on(
        (state) => state.members[DuelSide.Antagonist].shell,
        handleAntagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.customShell,
        handleAntagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.members[DuelSide.Antagonist].augments,
        handleAntagonistEquipmentChange,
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
  }, [material, thickness]);

  const items = usePlateItems(plates);

  return (
    <>
      <Batch items={items} material={excludeMaterial} renderOrder={3} />
      <Batch items={items} material={material} renderOrder={4} />
    </>
  );
}
