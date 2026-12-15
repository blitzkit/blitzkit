import { invalidate, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { Color } from "three";
import { getNodes } from "../../core/three/nodeLoader";
import type { WebGPURenderer } from "../../core/three/nodes";
import { useGraphicsFeature } from "../../hooks/useGraphicsFeature";
import { GraphicsFeature } from "../../stores/graphicsFeatures";
import {
  Tankopedia,
  type ShotLayerBase,
  type ShotStatus,
} from "../../stores/tankopedia";

const PENETRATION_COLOR = new Color(1, 0.55, 0.15);
const BLOCKED_COLOR = new Color(1, 0.2, 0.1);
const RICOCHET_COLOR = new Color(1, 0.9, 0.35);
const SPLASH_COLOR = new Color(1, 0.4, 0);

const SPARK_COLORS = new Map<ShotStatus, Color>([
  ["penetration", PENETRATION_COLOR],
  ["blocked", BLOCKED_COLOR],
  ["ricochet", RICOCHET_COLOR],
  ["splash", SPLASH_COLOR],
]);

// sparks where the last shot landed, simulated on the GPU
export function ShotCardSparks() {
  const enabled = useGraphicsFeature(GraphicsFeature.GpuParticles);

  return enabled ? <ShotCardSparksActive /> : null;
}

function createSparks() {
  const { ShotSparks } = getNodes();

  return new ShotSparks();
}

function ShotCardSparksActive() {
  const gl = useThree((state) => state.gl) as unknown as WebGPURenderer;
  const shot = Tankopedia.use((state) => state.shot);
  const [sparks] = useState(createSparks);

  useEffect(() => () => sparks.dispose(), [sparks]);

  useEffect(() => {
    if (shot === undefined) return;

    const ricocheted = shot.in.status === "ricochet";
    const layers = shot.in.layers.filter((layer) => layer.type !== null);
    // a ricochet sprays from where it bounced, along its new path
    const layer = (ricocheted ? layers.at(-1) : layers[0]) as ShotLayerBase;
    const direction =
      ricocheted && shot.out !== undefined
        ? shot.out.surfaceNormal
        : shot.in.surfaceNormal;

    sparks.burst(gl, layer.point, direction, SPARK_COLORS.get(shot.in.status)!);
    invalidate();
  }, [gl, shot, sparks]);

  useFrame((_, delta) => {
    if (sparks.update(gl, delta)) invalidate();
  });

  return <primitive object={sparks.object} />;
}
