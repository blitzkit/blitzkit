attribute float particleBirth;
attribute float particleLife;
attribute vec3 particlePosition;
attribute vec3 particleVelocity;
attribute vec2 particleSize;
attribute vec3 particleAngle;
attribute vec3 particleSpin;
uniform float time;
uniform bool inherit;
uniform vec3 acceleration;
uniform vec3 drag;
uniform sampler2D curves;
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

vec4 curve(int row, float progress) {
  vec2 size = vec2(textureSize(curves, 0));

  return textureLod(
    curves,
    vec2(progress * (size.x - 1.0) + 0.5, float(row) + 0.5) / size,
    0.0
  );
}

// where drag and a constant acceleration take a particle by an age
vec3 travel(float age) {
  bvec3 free = lessThan(abs(drag), vec3(0.001));
  vec3 damping = mix(drag, vec3(1.0), free);
  vec3 dragged = (1.0 - exp(-damping * age)) / damping;
  vec3 coasted = mix(dragged, vec3(age), free);
  vec3 pushed = mix((age - dragged) / damping, vec3(0.5 * age * age), free);

  return particleVelocity * coasted + acceleration * pushed;
}

void main() {
  float age = time - particleBirth;

  vUv = uv;
  vFresnel = 1.0;

  if (age < 0.0 || age >= particleLife) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);

    return;
  }

  float progress = age / particleLife;
  vec3 center = particlePosition + travel(age);
  vec2 size = particleSize * curve(CURVE_SIZE, progress).xy;
  vec3 angle = particleAngle + particleSpin * age;
  vec4 mvPosition =
    (inherit ? modelViewMatrix : viewMatrix) * vec4(center, 1.0);

  vColor = curve(CURVE_COLOR, progress);

  if (facing) {
    // the game turns an emitter-facing quad about its own axes like this
    vec3 sines = sin(angle);
    vec3 cosines = cos(angle);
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
    ) * size;

    mvPosition.xyz +=
      mat3(modelViewMatrix) * (across * corner.x + up * corner.y);

    if (fresnel) {
      vec3 normal = normalize(normalMatrix * cross(across, up));
      float facingView = abs(dot(normal, normalize(-mvPosition.xyz)));

      // so quads fade out as they turn edge on
      vFresnel =
        fresnelBias + (1.0 - fresnelBias) * pow(facingView, fresnelPower);
    }
  } else {
    float c = cos(angle.z);
    float s = sin(angle.z);

    // a billboard always faces the camera
    mvPosition.xy += vec2(
      position.x * c - position.y * s,
      position.x * s + position.y * c
    ) * size;
  }

  gl_Position = projectionMatrix * mvPosition;

  #ifdef VERTEX_FOG
    vFog = mapFog(mvPosition.xyz);
  #endif
}
