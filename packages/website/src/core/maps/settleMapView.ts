import type { TransitionEvent } from "react";
import { Maps } from "../../stores/maps";

// Swaps in the requested view once the outgoing one has finished fading out
export function settleMapView(event: TransitionEvent) {
  if (event.target !== event.currentTarget) return;

  if (Maps.state.shownView === Maps.state.view) return;

  Maps.mutate((state) => {
    state.shownView = state.view;
  });
}
