import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import {
  smoothedModelTransformEvent,
  targetModelTransformEvent,
} from "../../core/blitzkit/modelTransform";
import { dampAngles } from "../../core/three/dampAngles";

export function ModelTransformSmoother() {
  useEffect(() => {
    function handleModelTransform() {
      invalidate();
    }

    handleModelTransform();
    targetModelTransformEvent.on(handleModelTransform);

    return () => {
      targetModelTransformEvent.off(handleModelTransform);
    };
  }, []);

  useFrame((_, delta) => {
    const transform = { ...smoothedModelTransformEvent.last! };

    if (!dampAngles(transform, targetModelTransformEvent.last!, delta)) return;

    smoothedModelTransformEvent.dispatch(transform);
    invalidate();
  });

  return null;
}
