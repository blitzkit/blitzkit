import { isExplosive, resolvePenetrationCoefficient } from "@blitzkit/core";
import { useEffect, useMemo } from "react";
import { AdditiveBlending, MeshBasicMaterial, ShaderMaterial } from "three";
import { degToRad } from "three/src/math/MathUtils.js";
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

interface SpacedArmorSubSpacedProps {
  plates: ArmorPlate[];
}

const depthWriteMaterial = new MeshBasicMaterial({
  depthWrite: true,
  colorWrite: false,
});

function createMaterial() {
  switch (RENDER_BACKEND) {
    case RenderBackend.WebGPU: {
      return getNodes().createSpacedArmorMaterial(AdditiveBlending);
    }

    case RenderBackend.WebGL: {
      return new ShaderMaterial({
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
      });
    }
  }
}

export function SpacedArmorSubSpaced({ plates }: SpacedArmorSubSpacedProps) {
  const material = useMemo(createMaterial, []);

  useEffect(() => {
    function handleShellChange() {
      const tankopediaEphemeral = Tankopedia.state;
      const shell =
        tankopediaEphemeral.customShell ?? getDuelModules("antagonist").shell;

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
      const protagonist = getDuelModules("protagonist").tank;

      const hasEnhancedArmor = hasEquipment(
        110,
        protagonist.equipment_preset,
        Tankopedia.state.protagonist.equipment,
      );
      const equalizer =
        (Tankopedia.state.environment.equalize
          ? protagonist.equalizer?.armor
          : undefined) ?? 1;

      material.uniforms.thicknessCoefficient.value =
        (hasEnhancedArmor ? 1.04 : 1) * equalizer;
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
      material.uniforms.penetration.value =
        penetration *
        resolvePenetrationCoefficient(
          hasCalibratedShells,
          Tankopedia.state.environment.equalize,
          shell.type,
          antagonist.equalizer,
        );
    }

    handleShellChange();
    handleProtagonistEquipmentChange();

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
