import { resolvePenetrationCoefficient } from "@blitzkit/core";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  MeshBasicMaterial,
  Plane,
  ShaderMaterial,
} from "three";
import { getNodes } from "../../core/three/nodeLoader";
import { RENDER_BACKEND, RenderBackend } from "../../core/three/renderBackend";
import type { ArmorPlate } from "../../hooks/useArmorPlates";
import { getDuelModules } from "../../hooks/useDuelModules";
import { hasEquipment } from "../../hooks/useEquipment";
import { usePlateItems } from "../../hooks/usePlateItems";
import { Tankopedia } from "../../stores/tankopedia";
import { Batch } from "../Batch";
import fragmentShader from "./shaders/fragment.glsl?raw";
import vertexShader from "./shaders/vertex.glsl?raw";

function createMaterial(clip?: Plane) {
  switch (RENDER_BACKEND) {
    case RenderBackend.WebGPU: {
      return getNodes().createExternalArmorMaterial(AdditiveBlending, clip);
    }

    case RenderBackend.WebGL: {
      return new ShaderMaterial({
        ...(clip ? { clippingPlanes: [clip] } : {}),

        fragmentShader,
        vertexShader,

        depthTest: true,
        depthWrite: false,
        blending: AdditiveBlending,
        clipping: clip !== undefined,

        uniforms: {
          thickness: { value: null },
          penetration: { value: null },
        },
      });
    }
  }
}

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
  const material = useMemo(() => createMaterial(clip), [clip]);

  useEffect(() => {
    function handleShellChange() {
      const tankopediaEphemeral = Tankopedia.state;
      const shell =
        tankopediaEphemeral.customShell ?? getDuelModules("antagonist").shell;
      material.uniforms.penetration.value = shell.penetration!.near;
    }
    function handleProtagonistEquipmentChange() {
      const protagonist = getDuelModules("protagonist").tank;

      const hasEnhancedArmor = hasEquipment(
        110,
        protagonist.equipment_preset,
        Tankopedia.state.protagonist.equipment,
      );
      const equalizer =
        (Tankopedia.state.equalize
          ? protagonist.equalizer?.armor
          : undefined) ?? 1;

      material.uniforms.thickness.value =
        thickness * (hasEnhancedArmor ? 1.04 : 1) * equalizer;
    }
    function handleAntagonistEquipmentChange() {
      const antagonist = getDuelModules("antagonist").tank;

      const tankopediaEphemeral = Tankopedia.state;
      const shell =
        tankopediaEphemeral.customShell ?? getDuelModules("antagonist").shell;
      const penetration = shell.penetration!.near;
      const hasCalibratedShells = hasEquipment(
        103,
        antagonist.equipment_preset,
        Tankopedia.state.antagonist.equipment,
      );
      const equalize =
        (Tankopedia.state.equalize
          ? antagonist.equalizer?.penetration
          : undefined) ?? 1;

      material.uniforms.penetration.value =
        penetration *
        resolvePenetrationCoefficient(
          hasCalibratedShells,
          Tankopedia.state.equalize,
          shell.type,
          antagonist.equalizer,
        ) *
        equalize;
    }

    handleShellChange();
    handleProtagonistEquipmentChange();
    handleAntagonistEquipmentChange();

    const unsubscribes = [
      Tankopedia.on((state) => state.antagonist.shell, handleShellChange),
      Tankopedia.on((state) => state.customShell, handleShellChange),
      Tankopedia.on(
        (state) => state.protagonist.equipment,
        handleProtagonistEquipmentChange,
      ),
      Tankopedia.on(
        (state) => state.antagonist.equipment,
        handleAntagonistEquipmentChange,
      ),
      Tankopedia.on(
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
