import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { forwardRef, Suspense, useEffect, useRef } from "react";
import type { OrbitControls as OrbitControlsClass } from "three-stdlib";
import { controlsEnabledEvent } from "../../core/controlsEnabled";
import { canvasRenderer } from "../../core/three/webgpu";
import { CanvasCameraAspect } from "../CanvasCameraAspect";
import { Lighting } from "../Lighting";
import { MixerFallback } from "../MixerFallback";
import { MixerModel } from "../MixerModel";
import { SceneProps } from "../SceneProps";

export const MixerScene = forwardRef<HTMLCanvasElement>((_, ref) => {
  const controls = useRef<OrbitControlsClass>(null!);

  useEffect(() => {
    function handleControlsEnabled(event: QuicklimeEvent<boolean>) {
      if (!controls.current) return;
      controls.current.enabled = event.data;
    }

    controlsEnabledEvent.on(handleControlsEnabled);

    return () => {
      controlsEnabledEvent.off(handleControlsEnabled);
    };
  }, []);

  return (
    <Canvas
      ref={ref}
      gl={canvasRenderer()}
      shadows="soft"
      camera={{ fov: 45, position: [-4, 4, -7] }}
    >
      <CanvasCameraAspect />

      <OrbitControls
        ref={controls}
        maxDistance={20}
        minDistance={5}
        enableDamping={false}
        target={[0, 0.5, 0]}
      />

      <Lighting />
      <SceneProps />

      <Suspense fallback={<MixerFallback />}>
        <MixerModel />
      </Suspense>
    </Canvas>
  );
});
