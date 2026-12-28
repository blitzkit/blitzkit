import { Quicklime } from "quicklime";

export interface ModelTransformEventData {
  yaw: number;
  pitch: number;
}

export const targetModelTransformEvent = new Quicklime<ModelTransformEventData>(
  {
    pitch: 0,
    yaw: 0,
  },
);

export const smoothedModelTransformEvent =
  new Quicklime<ModelTransformEventData>({
    pitch: 0,
    yaw: 0,
  });
