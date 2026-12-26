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

  gl_FragColor = vec4(color.rgb * intensity, color.a * vFresnel);
}
