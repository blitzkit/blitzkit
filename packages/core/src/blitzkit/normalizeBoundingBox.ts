import { BoundingBox, ProtoVector3 } from "@blitzkit/protos/src/blitz";

export function normalizeBoundingBox(boundingBox: BoundingBox) {
  return {
    x: boundingBox.max!.x - boundingBox.min!.x,
    y: boundingBox.max!.y - boundingBox.min!.y,
    z: boundingBox.max!.z - boundingBox.min!.z,
  } satisfies ProtoVector3;
}
