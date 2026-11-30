import { resolvePenetrationCoefficient } from "@blitzkit/core";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  MeshBasicMaterial,
  Plane,
  ShaderMaterial,
} from "three";
import { hasEquipment } from "../../../../../../core/blitzkit/hasEquipment";
import type { ArmorPlate } from "../../../../../../hooks/useArmorPlates";
import { usePlateItems } from "../../../../../../hooks/usePlateItems";
import { Duel } from "../../../../../../stores/duel";
import { Tankopedia } from "../../../../../../stores/tankopedia";
import { Batch } from "../../../../../Batch";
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
    function handleShellChange() {
      const tankopediaEphemeral = Tankopedia.state;
      const shell =
        tankopediaEphemeral.customShell ?? Duel.state.antagonist.shell;
      material.uniforms.penetration.value = shell.penetration!.near;
    }
    function handleProtagonistEquipmentChange() {
      const equipment = Duel.state.protagonist.equipmentMatrix;
      const hasEnhancedArmor = hasEquipment(
        110,
        Duel.state.protagonist.tank.equipment_preset,
        equipment,
      );
      const equalizer =
        (Duel.state.equalize
          ? Duel.state.protagonist.tank.equalizer?.armor
          : undefined) ?? 1;

      material.uniforms.thickness.value =
        thickness * (hasEnhancedArmor ? 1.04 : 1) * equalizer;
    }
    function handleAntagonistEquipmentChange() {
      const equipment = Duel.state.antagonist.equipmentMatrix;
      const tankopediaEphemeral = Tankopedia.state;
      const shell =
        tankopediaEphemeral.customShell ?? Duel.state.antagonist.shell;
      const penetration = shell.penetration!.near;
      const hasCalibratedShells = hasEquipment(
        103,
        Duel.state.antagonist.tank.equipment_preset,
        equipment,
      );
      const equalize =
        (Duel.state.equalize
          ? Duel.state.antagonist.tank.equalizer?.penetration
          : undefined) ?? 1;

      material.uniforms.penetration.value =
        penetration *
        resolvePenetrationCoefficient(
          hasCalibratedShells,
          Duel.state.equalize,
          shell.type,
          Duel.state.antagonist.tank.equalizer,
        ) *
        equalize;
    }

    handleShellChange();
    handleProtagonistEquipmentChange();
    handleAntagonistEquipmentChange();

    const unsubscribes = [
      Duel.on((state) => state.antagonist.shell, handleShellChange),
      Tankopedia.on((state) => state.customShell, handleShellChange),
      Duel.on(
        (state) => state.protagonist.equipmentMatrix,
        handleProtagonistEquipmentChange,
      ),
      Duel.on(
        (state) => state.antagonist.equipmentMatrix,
        handleAntagonistEquipmentChange,
      ),
      Duel.on(
        (state) => state.equalize,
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
