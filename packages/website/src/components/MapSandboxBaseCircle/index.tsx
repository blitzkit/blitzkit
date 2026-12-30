import { alias } from "@blitzkit/core";
import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { TextureLoader } from "three";
import { createBaseCircleGeometry } from "../../core/maps/baseCircle";
import type { MapBase, MapFog } from "../../core/maps/extras";
import { createBaseCircleMaterial } from "../../core/maps/materials/baseCircle";
import type { BaseSurface } from "../../types/baseSurface";
import type { MapBaseOwner } from "../../types/mapBaseOwner";

interface MapSandboxBaseCircleProps {
  base: MapBase;
  owner: MapBaseOwner;
  surface: BaseSurface;
  fog: MapFog | null;
}

export function MapSandboxBaseCircle({
  base,
  owner,
  surface,
  fog,
}: MapSandboxBaseCircleProps) {
  const albedo = useLoader(
    TextureLoader,
    alias("api", "maps/base-circle.webp"),
  );
  const geometry = useMemo(
    () => createBaseCircleGeometry(base, surface),
    [base, surface],
  );
  const material = useMemo(() => {
    albedo.flipY = false;
    albedo.needsUpdate = true;

    return createBaseCircleMaterial(albedo, owner, fog);
  }, [albedo, owner, fog]);

  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  return <mesh geometry={geometry} material={material} />;
}
