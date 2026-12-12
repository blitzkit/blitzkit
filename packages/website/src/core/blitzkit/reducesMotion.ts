import { App, ReduceMotion } from "../../stores/app";

// The device preference, followed when the setting is left on Device
export const reducedMotionMedia = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
);

// Whether motion is reduced, following the device when the setting says to
export function reducesMotion() {
  switch (App.state.reduceMotion) {
    case ReduceMotion.Device:
      return reducedMotionMedia.matches;

    case ReduceMotion.On:
      return true;

    case ReduceMotion.Off:
      return false;
  }
}
