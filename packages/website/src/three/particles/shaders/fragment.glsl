uniform sampler2D sprite;
uniform float intensity;
uniform int blending;
uniform bool blended;
uniform float erosionAcceleration;
varying vec2 vUv;
varying vec2 vNextUv;
varying float vFrameMix;
varying vec4 vColor;
varying float vFresnel;
varying float vErosion;

void main() {
  vec4 texel = texture2D(sprite, vUv);

  if (blended) texel = mix(texel, texture2D(sprite, vNextUv), vFrameMix);

  // faint parts go first, the faster the higher the acceleration
  texel.a -=
    (erosionAcceleration + 1.0 - texel.a * erosionAcceleration) * vErosion;
  texel.a = max(texel.a, 0.0);

  vec4 color = texel * vColor;

  // plain additive ignores the particle's own alpha
  if (blending == BLENDING_ADDITIVE) color.a = texel.a;

  color.rgb *= intensity;

  #ifdef VERTEX_FOG
    color.rgb = mix(color.rgb, vFog.rgb, vFog.a * fogStrength);
  #endif

  gl_FragColor = vec4(color.rgb, color.a * vFresnel);
}
