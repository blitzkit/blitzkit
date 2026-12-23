import { resolvePenetrationCoefficient } from "@blitzkit/core";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  MeshBasicMaterial,
  Plane,
  ShaderMaterial,
} from "three";
import type { ArmorPlate } from "../../hooks/useArmorPlates";
import { getDuelModules } from "../../hooks/useDuelModules";
import { hasEquipment } from "../../hooks/useEquipment";
import { usePlateItems } from "../../hooks/usePlateItems";
import { Tankopedia } from "../../stores/tankopedia";
import { resolveAugmentedShell } from "../../tankopedia/resolveAugmentedShell";
import { resolveThicknessCoefficient } from "../../tankopedia/resolveThicknessCoefficient";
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
      const { protagonist, environment } = Tankopedia.state;

      material.uniforms.thickness.value =
        thickness *
        resolveThicknessCoefficient(protagonist, environment.equalize);
    }
    function handleAntagonistEquipmentChange() {
      const antagonist = getDuelModules("antagonist").tank;

      const tankopediaEphemeral = Tankopedia.state;
      const shell =
        tankopediaEphemeral.customShell ??
        resolveAugmentedShell(tankopediaEphemeral.antagonist);
      const penetration = shell.penetration!.near;
      const hasCalibratedShells = hasEquipment(
        103,
        antagonist.equipment_preset,
        Tankopedia.state.antagonist.equipment,
      );
      material.uniforms.penetration.value =
        penetration *
        resolvePenetrationCoefficient(
          hasCalibratedShells,
          Tankopedia.state.environment.equalize,
          shell.type,
          antagonist.equalizer,
        );
    }

    handleProtagonistEquipmentChange();
    handleAntagonistEquipmentChange();

    const unsubscribes = [
      Tankopedia.on(
        (state) => state.antagonist.shell,
        handleAntagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.customShell,
        handleAntagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.protagonist.equipment,
        handleProtagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.protagonist.augments,
        handleProtagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.antagonist.equipment,
        handleAntagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.antagonist.augments,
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
