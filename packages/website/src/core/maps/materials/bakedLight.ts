import { SHADOW_COLOR } from "./common";

const shadowPars = /* glsl */ `
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>

  uniform vec3 shadowColor;
`;

// The colors are already lit, so three's lights only get to darken them in the
// shadows of tanks, by the color the game has for that
const showBakedLight = /* glsl */ `
  vec3 shadowTint = sRGBTransferEOTF(vec4(shadowColor, 1.0)).rgb;

  reflectedLight = ReflectedLight(
    vec3(0.0),
    vec3(0.0),
    diffuseColor.rgb * mix(shadowTint, vec3(1.0), getShadowMask()),
    vec3(0.0)
  );
`;

// For the ground, whose colors have its light in them. Stock materials ignore
// either every light or none, and can't take shadows without.
export const bakedLightPatches = new Map([
  ["#include <shadowmap_pars_fragment>", shadowPars],
  ["#include <aomap_fragment>", showBakedLight],
]);

export const bakedLightUniforms = { shadowColor: { value: SHADOW_COLOR } };
