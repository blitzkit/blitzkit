import type { MeshStandardMaterial } from "three";
import { MAP_TEXTURE_ANISOTROPY } from "../../../config/maps";
import type { MapMaterialExtras, MapWind } from "../extras";
import { createDecalObjectMaterial } from "./decalObject";
import { createDetailObjectMaterial } from "./detailObject";
import { createOutlandMaterial } from "./outland";
import { releaseImage } from "./releaseImage";
import { createStandardGrassMaterial } from "./standardGrass";
import { createStandardTerrainMaterial } from "./standardTerrain";
import { createSunlitObjectMaterial } from "./sunlitObject";
import { createTiledTerrainMaterial } from "./tiledTerrain";
import { createTreeMaterial } from "./tree";
import { createUnlitObjectMaterial } from "./unlitObject";

// The glTF material as three loaded it, but for what has baked light, holds more
// than its slots are for or doesn't stay where its vertices are
export function createStandardMaterial(
  source: MeshStandardMaterial,
  extras: MapMaterialExtras,
  pivoted: boolean,
  wind: MapWind | null,
) {
  if (extras.kind === "terrain") {
    return extras.pbr
      ? createStandardTerrainMaterial(source, extras)
      : createTiledTerrainMaterial(source, extras);
  }

  if (extras.outland !== undefined) {
    for (const map of [source.normalMap, source.aoMap]) {
      map!.anisotropy = MAP_TEXTURE_ANISOTROPY;
      releaseImage(map!);
    }

    return createOutlandMaterial(source, extras);
  }

  if (source.map !== null) {
    source.map.anisotropy = MAP_TEXTURE_ANISOTROPY;
    releaseImage(source.map);
  }

  if (extras.kind === "grass") {
    return createStandardGrassMaterial(source, extras);
  }

  if (extras.unlit) return createUnlitObjectMaterial(source, extras);

  const maps = [
    source.normalMap,
    source.roughnessMap,
    source.metalnessMap,
    source.aoMap,
    source.alphaMap,
  ];

  for (const map of maps) {
    if (map === null) continue;

    map.anisotropy = MAP_TEXTURE_ANISOTROPY;
    releaseImage(map);
  }

  source.userData.batchable = true;

  if (pivoted) return createTreeMaterial(source, extras, wind);
  if (extras.decal) return createDecalObjectMaterial(source);

  if (extras.detailScale !== undefined) {
    return createDetailObjectMaterial(source, extras);
  }

  return extras.lightmap ? createSunlitObjectMaterial(source, extras) : source;
}
