import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect } from "react";
import {
  displayedModelTransformEvent,
  modelTransformEvent,
} from "../../core/blitzkit/modelTransform";
import { dampAngles } from "../../core/three/dampAngles";

export function ModelTransformSmoother() {
  useEffect(() => {
    function handleModelTransform() {
      invalidate();
    }

    handleModelTransform();
    modelTransformEvent.on(handleModelTransform);

    return () => {
      modelTransformEvent.off(handleModelTransform);
    };
  }, []);

  useFrame((_, delta) => {
    const transform = { ...displayedModelTransformEvent.last! };

    if (!dampAngles(transform, modelTransformEvent.last!, delta)) return;

    displayedModelTransformEvent.dispatch(transform);
    invalidate();
  });

  return null;
}
