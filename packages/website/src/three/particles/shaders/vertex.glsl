attribute float particleProgress;
attribute vec3 particlePosition;
attribute vec3 particleVelocity;
attribute vec2 particleSize;
attribute vec3 particleAngle;
attribute vec3 particleFrame;
uniform bool inherit;
uniform vec2 sheet;
uniform bool isLong;
uniform vec2 longScale;
uniform sampler2D curves;
uniform bool facing;
uniform vec3 axisX;
uniform vec3 axisY;
uniform vec2 pivot;
uniform bool fresnel;
uniform float fresnelBias;
uniform float fresnelPower;
varying vec2 vUv;
varying vec2 vNextUv;
varying float vFrameMix;
varying vec4 vColor;
varying float vFresnel;
varying float vErosion;

vec4 curve(int row, float progress) {
  vec2 size = vec2(textureSize(curves, 0));

  return textureLod(
    curves,
    vec2(progress * (size.x - 1.0) + 0.5, float(row) + 0.5) / size,
    0.0
  );
}

vec2 frameUv(float frame) {
  vec2 cell = vec2(mod(frame, sheet.x), floor(frame / sheet.x));

  return (cell + uv) / sheet;
}

void main() {
  vec4 sizes = curve(CURVE_SIZE, particleProgress);
  vec2 size = particleSize * sizes.xy;
  vec3 angle = particleAngle;
  mat4 toView = inherit ? modelViewMatrix : viewMatrix;
  vec4 mvPosition = toView * vec4(particlePosition, 1.0);
  // the game's quads reach across to the left and up from the bottom
  vec2 corner = vec2(
    0.5 * (1.0 + pivot.x) - uv.x,
    uv.y - 0.5 + 0.5 * pivot.y
  ) * size;

  vUv = frameUv(particleFrame.x);
  vNextUv = frameUv(particleFrame.y);
  vFrameMix = particleFrame.z;
  vFresnel = 1.0;
  vColor = curve(CURVE_COLOR, particleProgress);
  vErosion = clamp(1.0 - sizes.z, 0.0, 1.0);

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
    vec3 across = vec3(1.0, 0.0, 0.0);
    vec3 up = vec3(0.0, 1.0, 0.0);

    if (isLong) {
      vec3 velocity = mat3(toView) * particleVelocity;
      float speed = length(velocity);

      up = speed < 0.000001
        ? vec3(0.0, longScale.y, 0.0)
        : velocity * (longScale.x / speed + longScale.y);
      // towards what a camera that looks along -z sees
      across = normalize(cross(up, vec3(0.0, 0.0, -1.0)));
    }

    float c = cos(angle.z);
    float s = sin(angle.z);

    // a billboard always faces the camera
    mvPosition.xyz +=
      (across * c - up * s) * corner.x - (up * c + across * s) * corner.y;
  }

  gl_Position = projectionMatrix * mvPosition;

  #ifdef VERTEX_FOG
    vFog = mapFog(mvPosition.xyz);
  #endif
}
