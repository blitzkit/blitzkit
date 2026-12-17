import { invalidate } from "@react-three/fiber";
import type { QuicklimeEvent } from "quicklime";
import { useEffect } from "react";
import { transitionEvent } from "../components/Lighting";
import type { Skin } from "./useSkin";

// particles are light, so they fade with the lights like emissive parts
export function useParticleIntensity(skins: Skin[]) {
  useEffect(() => {
    function apply(intensity: number) {
      for (const { particles } of skins) particles.setIntensity(intensity);

      invalidate();
    }

    function handleTransitionEvent(event: QuicklimeEvent<number>) {
      apply(event.data);
    }

    apply(transitionEvent.last!);
    transitionEvent.on(handleTransitionEvent);

    return () => {
      transitionEvent.off(handleTransitionEvent);
    };
  }, [skins]);
}
