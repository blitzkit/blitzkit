import { ShaderChunk, type WebGLProgramParametersWithUniforms } from "three";
import { SPOT_LIGHT_ANGLE, SPOT_LIGHT_TANK_FLOOR } from "../../config/lighting";

const FALLOFF = "smoothstep( coneCosine, penumbraCosine, angleCosine )";
// scales with the cone, so tanks still fade in and out as the lights open
const FLOOR = SPOT_LIGHT_TANK_FLOOR / (1 - Math.cos(SPOT_LIGHT_ANGLE));
const LIGHTS = ShaderChunk.lights_pars_begin.replace(
  FALLOFF,
  `max( ${FALLOFF}, ${FLOOR} * ( 1.0 - coneCosine ) )`,
);

export function spotLightFloor(shader: WebGLProgramParametersWithUniforms) {
  shader.fragmentShader = shader.fragmentShader.replace(
    "#include <lights_pars_begin>",
    LIGHTS,
  );
}
