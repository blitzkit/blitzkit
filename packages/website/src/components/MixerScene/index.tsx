import { Canvas } from "@react-three/fiber";
import { forwardRef, Suspense } from "react";
import { CanvasSmallestDimensionFov } from "../CanvasSmallestDimensionFov";
import { Lighting } from "../Lighting";
import { MixerControls } from "../MixerControls";
import { MixerFallback } from "../MixerFallback";
import { MixerModel } from "../MixerModel";
import { ModelTransformSmoother } from "../ModelTransformSmoother";
import { SceneProps } from "../SceneProps";

export const MixerScene = forwardRef<HTMLCanvasElement>((_, ref) => {
  return (
    <Canvas
      ref={ref}
      shadows="soft"
      camera={{ fov: 45, position: [-4, 4, -7] }}
    >
      <ModelTransformSmoother />
      <CanvasSmallestDimensionFov />
      <MixerControls />

      <Lighting />
      <SceneProps />

      <Suspense fallback={<MixerFallback />}>
        <MixerModel />
      </Suspense>
    </Canvas>
  );
});
