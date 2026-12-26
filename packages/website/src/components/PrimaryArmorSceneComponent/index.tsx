import { isExplosive } from "@blitzkit/core";
import { ShellType } from "@blitzkit/protos";
import { invalidate, useFrame } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { useEffect, useRef } from "react";
import {
  MeshBasicMaterial,
  NormalBlending,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector2,
} from "three";
import { degToRad } from "three/src/math/MathUtils.js";
import type { ArmorPlate } from "../../hooks/useArmorPlates";
import { getCharacteristics } from "../../hooks/useCharacteristics";
import { usePlateItems } from "../../hooks/usePlateItems";
import { Tankopedia } from "../../stores/tankopedia";
import { TankopediaPersistent } from "../../stores/tankopediaPersistent";
import { TankopediaHighlightMode } from "../../stores/tankopediaPersistent/constants";
import { duelShell } from "../../tankopedia/duelShell";
import { DuelSide } from "../../types/duelSide";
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
const HIGHLIGHT_MODE_INDICES = new Map([
  [TankopediaHighlightMode.Classic, 0],
  [TankopediaHighlightMode.Contrast, 1],
  [TankopediaHighlightMode.Advanced, 2],
]);

export function PrimaryArmorSceneComponent({
  plates,
}: PrimaryArmorSceneComponentProps) {
  const material = useRef(
    new ShaderMaterial({
      fragmentShader,
      vertexShader,

      fog: true,
      transparent: true,

      blending: NormalBlending,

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
    }),
  );

  useEffect(() => {
    function handleShellChange() {
      const shell = duelShell();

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
      material.current.uniforms.damage.value = getCharacteristics(
        DuelSide.Antagonist,
      ).get("_shell_damage");
      material.current.uniforms.explosionRadius.value = shell.explosion_radius;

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
      material.current.uniforms.thicknessCoefficient.value = getCharacteristics(
        DuelSide.Protagonist,
      ).get("_armor_thickness_coefficient");

      if (!noInvalidate) invalidate();
    }
    function handleAntagonistEquipmentChange(noInvalidate = false) {
      material.current.uniforms.penetration.value = getCharacteristics(
        DuelSide.Antagonist,
      ).get("penetration");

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
        (state) => state.members[DuelSide.Antagonist].consumables,
        handleShellChange,
      ),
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
        (state) => state.members[DuelSide.Protagonist].equipment,
        () => {
          handleProtagonistEquipmentChange();
          handleAntagonistEquipmentChange();
        },
      ),
      Tankopedia.on(
        (state) => state.members[DuelSide.Protagonist].augments,
        () => handleProtagonistEquipmentChange(),
      ),
      Tankopedia.on(
        (state) => state.members[DuelSide.Antagonist].equipment,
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
    material.current.uniforms.spacedArmorDepth.value =
      spacedArmorRenderTarget.depthTexture;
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
