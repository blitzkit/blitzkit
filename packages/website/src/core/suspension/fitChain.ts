import type { TrackChainPoint } from "@blitzkit/protos";
import { max, mean, min } from "lodash-es";
import type { Box3 } from "three";
import { TRACK_RESIZE_TOLERANCE } from "../../config/suspension";

// Some tanks, like the AS-XX 40 t, were resized after their chain was made. Chains
// that differ from the mesh by more than their size are left as they are
export function fitChain(chain: TrackChainPoint[], mesh: Box3) {
  const positions = chain.map(({ position }) => position);
  const heights = chain.map(({ height }) => height);
  // The model faces -Z
  const scales = [
    -mesh.min.z / max(positions)!,
    -mesh.max.z / min(positions)!,
    mesh.max.y / max(heights)!,
  ];

  if (max(scales)! - min(scales)! > TRACK_RESIZE_TOLERANCE) return chain;

  const scale = mean(scales);

  return chain.map(
    (point) =>
      ({
        ...point,

        position: point.position * scale,
        height: point.height * scale,
      }) satisfies TrackChainPoint,
  );
}
