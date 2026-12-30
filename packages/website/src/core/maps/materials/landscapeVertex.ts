import { LANDSCAPE_PATCH_SIZE_QUADS } from "../../../config/mapLandscape";

export const LANDSCAPE_DEFINES = {
  PATCH_QUADS: LANDSCAPE_PATCH_SIZE_QUADS.toFixed(1),
};

// Places a vertex of the terrain and its vUv. Ports the instanced and morphing
// path of the client's tilemask shader.
const landscapeVertexPars = /* glsl */ `
  varying vec2 vUv;

  #ifdef LANDSCAPE_PATCHES
    attribute vec3 edgeShift;
    attribute vec4 edgeMask;
    // The patch's place in its level, the samples between its vertices and
    // its morph
    attribute vec4 patchInfo;
    attribute vec4 neighborLodOffsets;
    attribute vec4 neighborMorphs;
    uniform highp sampler2D heightmap;
    uniform vec2 terrainMin;
    uniform vec2 terrainMax;

    float heightAt(vec2 texel) {
      ivec2 last = textureSize(heightmap, 0) - 1;

      return texelFetch(heightmap, min(ivec2(texel), last), 0).r;
    }
  #endif

  vec3 landscapePosition() {
    #ifdef LANDSCAPE_PATCHES
      float lodScale = exp2(dot(edgeMask, neighborLodOffsets));
      vec2 cell = position.xy + edgeShift.xy * mod(edgeShift.z, lodScale);
      vec2 texel = (patchInfo.xy * PATCH_QUADS + cell) * patchInfo.z;

      // Vertices the next level lacks sit halfway between two it has
      float step = patchInfo.z * lodScale;
      vec2 between = mod(texel / step, 2.0) * step;
      float accurate = heightAt(texel);
      float averaged =
        (heightAt(texel - between) + heightAt(texel + between)) * 0.5;

      float isEdge = dot(edgeMask, vec4(1.0));
      float morph = mix(patchInfo.w, dot(edgeMask, neighborMorphs), isEdge);
      vec2 last = vec2(textureSize(heightmap, 0) - 1);
      vec2 fraction = min(texel, last) / last;

      vUv = vec2(fraction.x, 1.0 - fraction.y);

      return vec3(
        mix(terrainMin, terrainMax, fraction),
        mix(averaged, accurate, morph)
      );
    #else
      vUv = uv;

      return position;
    #endif
  }
`;

export const landscapeVertexPatches = new Map([
  ["#include <common>", `#include <common>\n${landscapeVertexPars}`],
  // The fragment shaders read it from a texture
  ["#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 0.0, 1.0);"],
  ["#include <begin_vertex>", "vec3 transformed = landscapePosition();"],
]);
