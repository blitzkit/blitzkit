import {
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
} from "three";
import { MapRenderOrder } from "../../../types/mapRenderOrder";
import {
  MapBillboardType,
  type MapFog,
  type MapMaterialExtras,
  type MapSceneExtras,
  type MapWind,
} from "../extras";
import { createBorderMaterial } from "./border";
import { createObjectMaterial } from "./object";
import { PatchedStandardMaterial } from "./patchedStandard";
import { createShadowDepthMaterial } from "./shadow";
import { createSkyMaterial } from "./sky";
import { createStandardMaterial } from "./standard";
import { createWaterMaterial } from "./water";

export { mapFogStrength, mapTime, SHADOW_COLOR, SUN_DIRECTION } from "./common";

export const VEGETATION_COLLISION_TYPE = 8;

export function isBatchable(object: Mesh) {
  return !!(object.material as ShaderMaterial).userData?.batchable;
}

function hasAncestorValue(object: Object3D, key: string, value: unknown) {
  let current: Object3D | null = object;

  while (current) {
    if (current.userData[key] === value) return true;
    current = current.parent;
  }

  return false;
}

function hasAncestorFlag(object: Object3D, flag: string) {
  let current: Object3D | null = object;

  while (current) {
    if (current.userData[flag]) return true;
    current = current.parent;
  }

  return false;
}

function findWind(object: Object3D) {
  let current: Object3D | null = object;

  while (current) {
    if (current.userData.wind) return current.userData.wind as MapWind;
    current = current.parent;
  }
}

function createMaterial(
  object: Mesh,
  source: MeshStandardMaterial,
  extras: MapMaterialExtras,
  billboard: boolean,
  cylindrical: boolean,
  vertexColors: boolean,
  wind: MapWind | undefined,
  fog: MapFog | null,
) {
  if (extras.standard) {
    return createStandardMaterial(source, extras);
  }

  switch (extras.kind) {
    case "sky":
      return createSkyMaterial(source, extras);

    case "water":
      return createWaterMaterial(
        source,
        extras,
        object.geometry.hasAttribute("_tangent"),
        fog,
      );

    case "border":
      return createBorderMaterial();

    default:
      return createObjectMaterial(
        source,
        extras,
        billboard,
        cylindrical,
        vertexColors,
        wind,
        fog,
      );
  }
}

function renderOrderOf(extras: MapMaterialExtras) {
  switch (extras.kind) {
    case "sky":
      return MapRenderOrder.Sky;

    case "terrain":
      return MapRenderOrder.Terrain;

    case "grass":
      return MapRenderOrder.AlphaTested;

    case "object":
    case "speedTree":
      return extras.alphaTest && !extras.alphaBlend
        ? MapRenderOrder.AlphaTested
        : MapRenderOrder.Solid;

    case "water":
    case "border":
    case "collision":
      return MapRenderOrder.Solid;
  }
}

export function convertMaterials(scene: Object3D) {
  const sceneFog = (scene.userData as MapSceneExtras).fog;
  const converted = new Map<string, Material>();
  const depthMaterials = new Map<string, Material>();

  scene.updateMatrixWorld(true);

  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;

    if (
      object.material instanceof ShaderMaterial ||
      object.material instanceof MeshBasicMaterial ||
      object.material instanceof PatchedStandardMaterial
    ) {
      return;
    }

    const source = object.material as MeshStandardMaterial;
    const extras = source.userData as MapMaterialExtras;

    // particle sprites are left for the particle system to draw
    if (source.userData.particleSprite) return;

    if (extras.kind === "collision") {
      object.visible = false;
      return;
    }

    const billboard = object.geometry.hasAttribute("_pivot");
    const cylindrical = hasAncestorValue(
      object,
      "billboard",
      MapBillboardType.Cylindrical,
    );
    const vertexColors = object.geometry.hasAttribute("color");
    const wind =
      extras.kind === "speedTree" &&
      object.geometry.hasAttribute("_flexibility") &&
      object.geometry.hasAttribute("_angle_sin_cos")
        ? findWind(object)
        : undefined;
    const key = `${
      source.uuid
    }:${billboard}:${cylindrical}:${vertexColors}:${object.geometry.hasAttribute(
      "_tangent",
    )}:${JSON.stringify(wind)}`;

    if (!converted.has(key)) {
      const fog =
        sceneFog === undefined ? null : { ...sceneFog, ...extras.fog };

      converted.set(
        key,
        createMaterial(
          object,
          source,
          extras,
          billboard,
          cylindrical,
          vertexColors,
          wind,
          fog,
        ),
      );
    }

    object.material = converted.get(key)!;
    // Only of the tanks, since the shadows of what never moves are baked
    object.receiveShadow = !!extras.standard || !!extras.shadowReceiver;
    object.castShadow = hasAncestorFlag(object, "castShadow");
    object.renderOrder = renderOrderOf(extras);

    if (extras.kind === "grass") object.userData.grass = true;

    if (
      object.castShadow &&
      !extras.standard &&
      (extras.kind === "object" || extras.kind === "speedTree") &&
      (extras.alphaTest || extras.alphaBlend)
    ) {
      if (!depthMaterials.has(key)) {
        depthMaterials.set(
          key,
          createShadowDepthMaterial(object.material as ShaderMaterial, extras),
        );
      }

      object.customDepthMaterial = depthMaterials.get(key);
    }

    // Its bounds are of before it turned to the camera
    if (cylindrical) object.frustumCulled = false;

    if (extras.kind === "sky") object.frustumCulled = false;
  });
}
