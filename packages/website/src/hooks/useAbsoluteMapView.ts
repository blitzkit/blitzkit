import { Maps, MapView } from "../stores/maps";

// True when both the shown and the requested view are `view`
export function useAbsoluteMapView(view: MapView) {
  return Maps.use((state) => state.shownView === view && state.view === view);
}
