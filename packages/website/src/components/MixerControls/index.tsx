import { OrbitControls } from "@react-three/drei";
import type { QuicklimeEvent } from "quicklime";
import { useEffect, useRef } from "react";
import type { OrbitControls as OrbitControlsClass } from "three-stdlib";
import { controlsEnabledEvent } from "../../core/controlsEnabled";
import { useSmallestDimensionZoom } from "../../hooks/useSmallestDimensionZoom";

export function MixerControls() {
  const controls = useRef<OrbitControlsClass>(null!);
  const zoom = useSmallestDimensionZoom();

  useEffect(() => {
    function handleControlsEnabled(event: QuicklimeEvent<boolean>) {
      if (!controls.current) return;
      controls.current.enabled = event.data;
    }

    controlsEnabledEvent.on(handleControlsEnabled);

    return () => {
      controlsEnabledEvent.off(handleControlsEnabled);
    };
  }, []);

  return (
    <OrbitControls
      ref={controls}
      maxDistance={20}
      minDistance={5}
      enableDamping={false}
      target={[0, 0.5, 0]}
      // OrbitControls ignores the zoom of perspective cameras when panning
      panSpeed={1 / zoom}
    />
  );
}
