import { useMemo, type ComponentProps } from "react";
import type { Object3D } from "three";
import { useDuelModel } from "../../hooks/useDuelModel";
import { useSuspension } from "../../hooks/useSuspension";
import type { TrackSuspension } from "../../hooks/useTrackSuspension";
import { DuelSide } from "../../types/duelSide";
import type { TrackSide } from "../../types/trackSide";
import { TankModelSection } from "../TankModelSection";

interface TankModelTracksProps extends ComponentProps<typeof TankModelSection> {
  tank: number;
  wheels: Object3D[];
  trackSide: TrackSide;
}

// The tracks of a side, that slacken and tighten as they move
export function TankModelTracks({
  tank,
  wheels,
  trackSide,
  ...props
}: TankModelTracksProps) {
  const { track_texture_scale: textureScale } = useDuelModel(
    DuelSide.Protagonist,
  );
  const suspension = useSuspension(tank);
  const trackSuspension = useMemo(
    () =>
      ({
        suspension,
        side: trackSide,
        wheels,
        textureScale,
      }) satisfies TrackSuspension,
    [suspension, trackSide, wheels, textureScale],
  );

  return (
    <TankModelSection
      {...props}
      trackSide={trackSide}
      trackSuspension={trackSuspension}
    />
  );
}
