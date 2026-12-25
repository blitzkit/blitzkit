import { ShaderChunk } from "three";

/**
 * Reflects the scene's environment off metal only: metal has nothing else to
 * show between the lights' highlights, while everything else is lit by the
 * lights alone.
 */
ShaderChunk.lights_fragment_maps += /* glsl */ `
#if defined( USE_ENVMAP ) && defined( STANDARD )
  radiance *= metalnessFactor;
  iblIrradiance *= metalnessFactor;
#endif
`;
