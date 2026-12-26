uniform sampler2D camouflageColorMap;
uniform sampler2D camouflageAlphaMap;
uniform sampler2D camouflageMask;
uniform vec2 camouflageScale;
uniform mat3 camouflageTransform;
uniform vec4 camouflageTileColor;
uniform sampler2D camouflageNormalMap;
uniform float camouflageNormalBlend;
uniform sampler2D camouflageRoughnessMetallicMap;
uniform vec3 camouflageEmissiveColor;
uniform float camouflageLight;

#ifdef CAMOUFLAGE_ANIMATED
  varying vec4 vCamouflageAnimation;
#endif
