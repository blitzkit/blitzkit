import type { SC2, SceneComponentName, SceneComponentOf } from "@blitzkit/core";
import { isUndefined, omitBy } from "lodash-es";
import { Quaternion, Vector3 } from "three";
import { MAP_FOG_DEFAULTS } from "../../../config/mapFog";
import type { MapFog } from "../extras";
import type { MapContext } from "./context";
import { readFloats, type EffectiveMaterial } from "./materials";

function findSceneComponent<Name extends SceneComponentName>(
  sc2: SC2,
  name: Name,
) {
  return Object.values(sc2["#sceneComponentSets"].Default).find(
    (component): component is SceneComponentOf<Name> =>
      component["comp.typename"] === name,
  )!;
}

function defined(fog: Partial<MapFog>) {
  return omitBy(fog, isUndefined) as Partial<MapFog>;
}

// TODO: port dynamic_fog.yaml, which moves Holmeisk's fogStart and fogEnd over
// the battle
export function readSceneFog({ sc2 }: MapContext) {
  const config = findSceneComponent(sc2, "SceneRenderConfigComponent");
  const light = findSceneComponent(sc2, "DirectionalLightComponent");
  const rotation = new Quaternion(...light.transformNode.transform.rotation);

  // Lights shine down their own y axis
  const toLightDirection = new Vector3(0, 1, 0)
    .applyQuaternion(rotation)
    .toArray();

  const fog = defined({
    enabled: config.VERTEX_FOG,
    linear: config.FOG_LINEAR,
    atmosphere: config.FOG_ATMOSPHERE,
    halfspace: config.FOG_HALFSPACE,
    halfspaceLinear: config.FOG_HALFSPACE_LINEAR,
    color: config.fogColor?.slice(0, 3),
    limit: config.fogLimit,
    start: config.fogStart,
    end: config.fogEnd,
    density: config.fogDensity,
    atmosphereDistance: config.fogAtmosphereDistance,
    atmosphereColorSun: config.fogAtmosphereColorSun?.slice(0, 3),
    atmosphereColorSky: config.fogAtmosphereColorSky?.slice(0, 3),
    atmosphereScattering: config.fogAtmosphereScattering,
    halfspaceHeight: config.fogHalfspaceHeight,
    halfspaceFalloff: config.fogHalfspaceFalloff,
    halfspaceDensity: config.fogHalfspaceDensity,
    halfspaceLimit: config.fogHalfspaceLimit,
  });

  return {
    ...MAP_FOG_DEFAULTS,
    ...fog,

    toLightDirection,
  } satisfies MapFog;
}

export function readMaterialFog({ flags, properties }: EffectiveMaterial) {
  function flag(name: string) {
    return name in flags ? flags[name] === 1 : undefined;
  }

  function float(name: string) {
    return readFloats(properties[name], 1)?.[0];
  }

  function color(name: string) {
    return readFloats(properties[name], 3);
  }

  return defined({
    enabled: flag("VERTEX_FOG"),
    linear: flag("FOG_LINEAR"),
    atmosphere: flag("FOG_ATMOSPHERE"),
    halfspace: flag("FOG_HALFSPACE"),
    halfspaceLinear: flag("FOG_HALFSPACE_LINEAR"),
    color: color("fogColor"),
    limit: float("fogLimit"),
    start: float("fogStart"),
    end: float("fogEnd"),
    density: float("fogDensity"),
    atmosphereDistance: float("fogAtmosphereDistance"),
    atmosphereColorSun: color("fogAtmosphereColorSun"),
    atmosphereColorSky: color("fogAtmosphereColorSky"),
    atmosphereScattering: float("fogAtmosphereScattering"),
    halfspaceHeight: float("fogHalfspaceHeight"),
    halfspaceFalloff: float("fogHalfspaceFalloff"),
    halfspaceDensity: float("fogHalfspaceDensity"),
    halfspaceLimit: float("fogHalfspaceLimit"),
  });
}
