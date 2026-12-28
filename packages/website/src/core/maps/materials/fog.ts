import { Vector3, type IUniform } from "three";
import type { MapFog } from "../extras";
import { mapFogStrength } from "./common";

export function fogDefines(fog: MapFog | null) {
  const defines: Record<string, string> = {};

  if (fog === null || !fog.enabled) return defines;

  return Object.assign(defines, {
    VERTEX_FOG: "",
    ...(fog.linear && { FOG_LINEAR: "" }),
    ...(fog.atmosphere && { FOG_ATMOSPHERE: "" }),
    ...(fog.halfspace && { FOG_HALFSPACE: "" }),
    ...(fog.halfspaceLinear && { FOG_HALFSPACE_LINEAR: "" }),
  });
}

export function fogUniforms(fog: MapFog | null) {
  const uniforms: Record<string, IUniform> = {};

  if (fog === null || !fog.enabled) return uniforms;

  return Object.assign(uniforms, {
    fogStrength: mapFogStrength,
    fogToLightDirection: { value: new Vector3(...fog.toLightDirection) },
    fogColor: { value: new Vector3(...fog.color) },
    fogLimit: { value: fog.limit },
    fogStart: { value: fog.start },
    fogEnd: { value: fog.end },
    fogDensity: { value: fog.density },
    fogAtmosphereDistance: { value: fog.atmosphereDistance },
    fogAtmosphereColorSun: { value: new Vector3(...fog.atmosphereColorSun) },
    fogAtmosphereColorSky: { value: new Vector3(...fog.atmosphereColorSky) },
    fogAtmosphereScattering: { value: fog.atmosphereScattering },
    fogHalfspaceHeight: { value: fog.halfspaceHeight },
    fogHalfspaceFalloff: { value: fog.halfspaceFalloff },
    fogHalfspaceDensity: { value: fog.halfspaceDensity },
    fogHalfspaceLimit: { value: fog.halfspaceLimit },
  });
}

// Ports vp-fog-math.slh at high fog quality
export const fogVertexPars = /* glsl */ `
  #ifdef VERTEX_FOG
    uniform vec3 fogToLightDirection;
    uniform vec3 fogColor;
    uniform float fogLimit;
    uniform float fogStart;
    uniform float fogEnd;
    uniform float fogDensity;
    uniform float fogAtmosphereDistance;
    uniform vec3 fogAtmosphereColorSun;
    uniform vec3 fogAtmosphereColorSky;
    uniform float fogAtmosphereScattering;
    uniform float fogHalfspaceHeight;
    uniform float fogHalfspaceFalloff;
    uniform float fogHalfspaceDensity;
    uniform float fogHalfspaceLimit;
    varying vec4 vFog;

    float fogAwayFromZero(float value) {
      return abs(value) < 0.0001 ? 0.0001 : value;
    }

    vec4 mapFog(vec3 viewPosition) {
      float fogDistance = length(viewPosition);
      vec3 worldDirection = transpose(mat3(viewMatrix)) * viewPosition;
      // The map's z axis points up
      vec3 direction = vec3(worldDirection.x, -worldDirection.z, worldDirection.y);

      #ifdef FOG_LINEAR
        float amount = (fogDistance - fogStart) / (fogEnd - fogStart);
      #else
        float amount = 1.0 - exp(-fogDensity * fogDistance);
      #endif

      #ifdef FOG_HALFSPACE
        float eyeHeight = cameraPosition.y - fogHalfspaceHeight;
        float pointHeight = eyeHeight + direction.z;

        #ifdef FOG_HALFSPACE_LINEAR
          float below = step(eyeHeight, 0.0);
          float c1 = below * (pointHeight + eyeHeight);
          float c2 = min((1.0 - 2.0 * below) * pointHeight, 0.0);
          float g =
            -fogDistance * fogHalfspaceDensity *
            (c1 - c2 * c2 / max(abs(direction.z), 0.0001));
          float halfspaceAmount = 1.0 - exp2(-g);
        #else
          // The game multiplies these exponentials together, which overflows
          // from as high up as this camera goes
          float slope = fogAwayFromZero(direction.z / max(fogDistance, 0.0001));
          float eyeExponent = -fogHalfspaceFalloff * eyeHeight;
          float pointExponent = eyeExponent - fogHalfspaceFalloff * slope * fogDistance;
          float halfspaceAmount =
            fogHalfspaceDensity *
            (exp(min(eyeExponent, 80.0)) - exp(min(pointExponent, 80.0))) / slope;
        #endif

        amount += clamp(halfspaceAmount, 0.0, fogHalfspaceLimit);
      #endif

      amount = clamp(amount, 0.0, fogLimit);

      #ifdef FOG_ATMOSPHERE
        float sunAngle =
          dot(direction, fogToLightDirection) /
          (fogDistance * length(fogToLightDirection) + 0.001) * 0.5 + 0.5;
        vec3 atmosphereColor = mix(
          fogAtmosphereColorSky,
          fogAtmosphereColorSun,
          pow(max(sunAngle, 0.0), fogAtmosphereScattering)
        );
        float attenuation = clamp(fogDistance / fogAtmosphereDistance, 0.0, 1.0);

        return vec4(mix(fogColor, atmosphereColor, attenuation), amount);
      #else
        return vec4(fogColor, amount);
      #endif
    }
  #endif
`;

export const fogFragmentPars = /* glsl */ `
  #ifdef VERTEX_FOG
    uniform float fogStrength;
    varying vec4 vFog;
  #endif
`;

export function fogVertex(viewPosition: string) {
  return /* glsl */ `
    #ifdef VERTEX_FOG
      vFog = mapFog(${viewPosition});
    #endif
  `;
}

export function fogFragment(amount = "vFog.a") {
  return /* glsl */ `
    #ifdef VERTEX_FOG
      color.rgb = mix(color.rgb, vFog.rgb, ${amount} * fogStrength);
    #endif
  `;
}
