attribute vec3 particlePosition;
attribute vec2 particleSize;
attribute vec4 particleColor;
attribute vec3 particleAngle;
uniform bool facing;
uniform vec3 axisX;
uniform vec3 axisY;
uniform vec2 pivot;
uniform bool fresnel;
uniform float fresnelBias;
uniform float fresnelPower;
varying vec2 vUv;
varying vec4 vColor;
varying float vFresnel;

void main() {
  vUv = uv;
  vColor = particleColor;
  vFresnel = 1.0;

  float c = cos(particleAngle.z);
  float s = sin(particleAngle.z);

  if (facing) {
    // the game turns an emitter-facing quad about its own axes like this
    vec3 sines = sin(particleAngle);
    vec3 cosines = cos(particleAngle);
    vec3 axisZ = cross(axisX, axisY);
    vec3 across =
      cosines.z * cosines.x * axisX -
      sines.z * cosines.x * axisY +
      sines.x * axisZ;
    vec3 up = -(
      (sines.z * cosines.y + sines.x * cosines.z * sines.y) * axisX +
      (cosines.z * cosines.y - sines.x * sines.y * sines.z) * axisY -
      sines.y * cosines.x * axisZ
    );
    vec2 corner = vec2(
      0.5 * (1.0 + pivot.x) - uv.x,
      uv.y - 0.5 + 0.5 * pivot.y
    ) * particleSize;
    vec4 mvPosition = modelViewMatrix * vec4(
      particlePosition + across * corner.x + up * corner.y,
      1.0
    );

    if (fresnel) {
      vec3 normal = normalize(normalMatrix * cross(across, up));
      float facingView = abs(dot(normal, normalize(-mvPosition.xyz)));

      // so quads fade out as they turn edge on
      vFresnel =
        fresnelBias + (1.0 - fresnelBias) * pow(facingView, fresnelPower);
    }

    gl_Position = projectionMatrix * mvPosition;

    #ifdef VERTEX_FOG
      vFog = mapFog(mvPosition.xyz);
    #endif
  } else {
    vec4 mvPosition = modelViewMatrix * vec4(particlePosition, 1.0);

    mvPosition.xy += vec2(
      position.x * c - position.y * s,
      position.x * s + position.y * c
    ) * particleSize;
    gl_Position = projectionMatrix * mvPosition;

    #ifdef VERTEX_FOG
      vFog = mapFog(mvPosition.xyz);
    #endif

    // a billboard always faces the camera
  }
}
