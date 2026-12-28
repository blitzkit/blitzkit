uniform sampler2D sprite;
uniform float intensity;
uniform int blending;
varying vec2 vUv;
varying vec4 vColor;
varying float vFresnel;

void main() {
  vec4 texel = texture2D(sprite, vUv);
  vec4 color = texel * vColor;

  // plain additive ignores the particle's own alpha
  if (blending == BLENDING_ADDITIVE) color.a = texel.a;

  color.rgb *= intensity;

  #ifdef VERTEX_FOG
    color.rgb = mix(color.rgb, vFog.rgb, vFog.a * fogStrength);
  #endif

  gl_FragColor = vec4(color.rgb, color.a * vFresnel);
}
