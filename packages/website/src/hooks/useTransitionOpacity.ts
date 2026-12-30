import type { QuicklimeEvent } from "quicklime";
import { useLayoutEffect } from "react";
import type { Material } from "three";
import { transitionEvent } from "../components/Lighting";

// fades a transparent material with the lights; opaque ones are left alone
export function useTransitionOpacity(material: Material, maxOpacity: number) {
  useLayoutEffect(() => {
    if (!material.transparent) return;

    function handleTransitionEvent(event: QuicklimeEvent<number>) {
      material.opacity = maxOpacity * event.data;
    }

    material.opacity = maxOpacity * transitionEvent.last!;

    transitionEvent.on(handleTransitionEvent);

    return () => {
      transitionEvent.off(handleTransitionEvent);
    };
  }, [material, maxOpacity]);
}
