import { Quicklime } from "quicklime";

export interface ModelTransformEventData {
  yaw: number;
  pitch: number;
}

// where the tank is told to aim
export const modelTransformEvent = new Quicklime<ModelTransformEventData>({
  pitch: 0,
  yaw: 0,
});

// what is drawn, eased toward modelTransformEvent by ModelTransformSmoother
export const displayedModelTransformEvent =
  new Quicklime<ModelTransformEventData>({
    pitch: 0,
    yaw: 0,
  });
