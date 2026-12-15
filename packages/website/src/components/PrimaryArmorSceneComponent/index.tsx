import { isExplosive, resolvePenetrationCoefficient } from "@blitzkit/core";
import { ShellType } from "@blitzkit/protos";
import { invalidate, useFrame } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { useEffect, useRef } from "react";
import {
  MeshBasicMaterial,
  NormalBlending,
  ShaderMaterial,
  SubtractiveBlending,
  UniformsLib,
  UniformsUtils,
  Vector2,
} from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import { getNodes } from "../../core/three/nodeLoader";
import { RENDER_BACKEND, RenderBackend } from "../../core/three/renderBackend";
import type { ArmorPlate } from "../../hooks/useArmorPlates";
import { getDuelModules } from "../../hooks/useDuelModules";
import { hasEquipment } from "../../hooks/useEquipment";
import { usePlateItems } from "../../hooks/usePlateItems";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { TankopediaHighlightMode } from "../../stores/tankopediaPersistent/constants";
import { Batch } from "../Batch";
import { transitionEvent } from "../Lighting";
import { spacedArmorRenderTarget } from "../PrimaryArmorRenderTarget";
import fragmentShader from "./shaders/fragment.glsl?raw";
import vertexShader from "./shaders/vertex.glsl?raw";

interface PrimaryArmorSceneComponentProps {
  plates: ArmorPlate[];
}

const excludeMaterial = new MeshBasicMaterial({
  colorWrite: false,
});

// Mirrors the HIGHLIGHT_MODE_* constants in the fragment shader
export const HIGHLIGHT_MODE_INDICES = new Map([
  [TankopediaHighlightMode.Classic, 0],
  [TankopediaHighlightMode.Contrast, 1],
  [TankopediaHighlightMode.Advanced, 2],
]);

const date = new Date();
const isHalloween = date.getMonth() === 9 && date.getDate() === 31;

export const armorBlending = isHalloween ? SubtractiveBlending : NormalBlending;

function createMaterial() {
  switch (RENDER_BACKEND) {
    case RenderBackend.WebGPU: {
      const material = getNodes().createPrimaryArmorMaterial(armorBlending);

      material.uniforms.opacity.value = transitionEvent.last!;

      return material;
    }

    case RenderBackend.WebGL: {
      return createShaderMaterial();
    }
  }
}

function createShaderMaterial() {
  return new ShaderMaterial({
    fragmentShader,
    vertexShader,

    fog: true,
    transparent: true,

    blending: armorBlending,

    uniforms: UniformsUtils.merge([
      UniformsLib.common,
      UniformsLib.fog,

      {
        thicknessCoefficient: { value: null },
        penetration: { value: null },
        caliber: { value: null },
        ricochet: { value: null },
        normalization: { value: null },
        isExplosive: { value: null },
        canSplash: { value: null },
        damage: { value: null },
        explosionRadius: { value: null },
        highlightMode: { value: null },
        inverted: { value: null },
        opaque: { value: null },

        inverseProjectionMatrix: { value: null },
        resolution: { value: new Vector2() },
        spacedArmorBuffer: { value: null },
        spacedArmorDepth: { value: null },

        opacity: { value: transitionEvent.last! },
      },
    ]),
  });
}

export function PrimaryArmorSceneComponent({
  plates,
}: PrimaryArmorSceneComponentProps) {
  const material = useRef(createMaterial());

  useEffect(() => {
    function handleShellChange() {
      const shell =
        Tankopedia.state.customShell ?? getDuelModules("antagonist").shell;

      material.current.uniforms.caliber.value = shell.caliber;
      material.current.uniforms.ricochet.value = degToRad(
        isExplosive(shell.type) ? 90 : shell.ricochet!,
      );
      material.current.uniforms.normalization.value = degToRad(
        shell.normalization ?? 0,
      );
      material.current.uniforms.isExplosive.value = isExplosive(shell.type);
      material.current.uniforms.canSplash.value =
        shell.type === ShellType.SHELL_TYPE_HE;
      material.current.uniforms.damage.value = shell.armor_damage;
      // only HE shells have one, and only HE shells read it
      material.current.uniforms.explosionRadius.value =
        shell.explosion_radius ?? 0;

      handleProtagonistEquipmentChange(true);
      handleAntagonistEquipmentChange(true);

      invalidate();
    }
    function handleHighlightModeChange(highlightMode: TankopediaHighlightMode) {
      material.current.uniforms.highlightMode.value =
        HIGHLIGHT_MODE_INDICES.get(highlightMode)!;
      invalidate();
    }
    function handleInvertedHighlightChange(invertedHighlight: boolean) {
      material.current.uniforms.inverted.value = invertedHighlight;
      invalidate();
    }
    function handleOpaqueChange(opaque: boolean) {
      material.current.uniforms.opaque.value = opaque;
      invalidate();
    }
    function handleWireframeChange(wireframe: boolean) {
      material.current.wireframe = wireframe;
      invalidate();
    }
    function handleProtagonistEquipmentChange(noInvalidate = false) {
      const equipment = Tankopedia.state.protagonist.equipment;
      const protagonist = getDuelModules("protagonist").tank;
      const hasEnhancedArmor = hasEquipment(
        110,
        protagonist.equipment_preset,
        equipment,
      );
      const equalizer =
        (Tankopedia.state.environment.equalize
          ? protagonist.equalizer?.armor
          : undefined) ?? 1;

      material.current.uniforms.thicknessCoefficient.value =
        (hasEnhancedArmor ? 1.04 : 1) * equalizer;

      if (!noInvalidate) invalidate();
    }
    function handleAntagonistEquipmentChange(noInvalidate = false) {
      const antagonist = getDuelModules("antagonist").tank;

      const equipment = Tankopedia.state.antagonist.equipment;
      const tankopediaEphemeral = Tankopedia.state;
      const shell =
        tankopediaEphemeral.customShell ?? getDuelModules("antagonist").shell;
      const penetration = shell.penetration!.near;
      const hasCalibratedShells = hasEquipment(
        103,
        antagonist.equipment_preset,
        equipment,
      );

      material.current.uniforms.penetration.value =
        penetration *
        resolvePenetrationCoefficient(
          hasCalibratedShells,
          Tankopedia.state.environment.equalize,
          shell.type,
          antagonist.equalizer,
        );

      if (!noInvalidate) invalidate();
    }

    function handleTransitionEvent(event: QuicklimeEvent<number>) {
      material.current.uniforms.opacity.value = event.data;
    }

    handleShellChange();
    handleHighlightModeChange(TankopediaPersistent.state.highlightMode);
    handleInvertedHighlightChange(TankopediaPersistent.state.invertedHighlight);
    handleOpaqueChange(TankopediaPersistent.state.opaque);
    handleWireframeChange(TankopediaPersistent.state.wireframe);
    handleProtagonistEquipmentChange();
    handleAntagonistEquipmentChange();

    transitionEvent.on(handleTransitionEvent);

    const unsubscribes = [
      Tankopedia.on((state) => state.antagonist.shell, handleShellChange),
      Tankopedia.on((state) => state.customShell, handleShellChange),
      TankopediaPersistent.on(
        (state) => state.highlightMode,
        handleHighlightModeChange,
      ),
      TankopediaPersistent.on(
        (state) => state.invertedHighlight,
        handleInvertedHighlightChange,
      ),
      TankopediaPersistent.on((state) => state.opaque, handleOpaqueChange),
      TankopediaPersistent.on(
        (state) => state.wireframe,
        handleWireframeChange,
      ),
      Tankopedia.on(
        (state) => state.protagonist.equipment,
        () => handleProtagonistEquipmentChange(),
      ),
      Tankopedia.on(
        (state) => state.antagonist.equipment,
        () => handleAntagonistEquipmentChange(),
      ),
      Tankopedia.on(
        (state) => state.environment.equalize,
        () => {
          handleProtagonistEquipmentChange();
          handleAntagonistEquipmentChange();
        },
      ),
      () => transitionEvent.off(handleTransitionEvent),
    ];

    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe());
    };
  }, []);

  useFrame(({ gl, camera }) => {
    gl.getSize(material.current.uniforms.resolution.value).multiplyScalar(
      gl.getPixelRatio(),
    );
    material.current.uniforms.spacedArmorBuffer.value =
      spacedArmorRenderTarget.texture;

    // TankDynamicArmor makes it on its first frame, after this one
    if (spacedArmorRenderTarget.depthTexture !== null) {
      material.current.uniforms.spacedArmorDepth.value =
        spacedArmorRenderTarget.depthTexture;
    }

    material.current.uniforms.inverseProjectionMatrix.value =
      camera.projectionMatrixInverse;
  });

  const items = usePlateItems(plates);

  return (
    <>
      <Batch items={items} material={excludeMaterial} renderOrder={0} />
      <Batch items={items} material={material.current} renderOrder={1} />
    </>
  );
}
