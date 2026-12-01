precision mediump float;

varying vec3 vNormal;
varying vec3 vViewPosition;
varying float vThickness;

#include <batching_pars_vertex>

void main() {
  vec4 localPosition = vec4(position, 1.0);
  vec3 localNormal = normal;

  #ifdef USE_BATCHING
    #include <batching_vertex>

    localPosition = batchingMatrix * localPosition;
    localNormal = normalize(mat3(batchingMatrix) * localNormal);
  #endif

  #ifdef USE_BATCHING_COLOR
    vThickness = getBatchingColor(getIndirectIndex(gl_DrawID)).r;
  #else
    vThickness = 0.0;
  #endif

  vec4 vViewPosition4 = modelViewMatrix * localPosition;

  vViewPosition = vViewPosition4.xyz;
  vNormal = normalMatrix * localNormal;

  gl_Position = projectionMatrix * vViewPosition4;
}