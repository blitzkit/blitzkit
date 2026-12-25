varying vec3 vNormal;
varying vec3 vViewPosition;

uniform float opacity;
uniform float thicknessCoefficient;
varying float vThickness;
uniform float penetration;
uniform float caliber;
uniform float ricochet;
uniform float normalization;
uniform vec2 resolution;
uniform bool isExplosive;
uniform bool canSplash;
uniform float damage;
uniform float explosionRadius;
uniform int highlightMode;
uniform bool inverted;
uniform bool opaque;
uniform mat4 inverseProjectionMatrix;

uniform highp sampler2D spacedArmorBuffer;
uniform highp sampler2D spacedArmorDepth;

// Mirrors config/splashDamage.ts
const float SPLASH_DAMAGE_FACTOR = 0.5;
const float SPLASH_ARMOR_FACTOR = 1.1;

const float RANDOMIZATION_FACTOR = 0.05;
const float GREEN_VALUE = 0.392;
// past the roll's whole range, for shots that can never get through
const float UNREACHABLE_ROLL = 2.0;

// Mirrors HIGHLIGHT_MODE_INDICES in PrimaryArmorSceneComponent
const int HIGHLIGHT_MODE_CLASSIC = 0;
const int HIGHLIGHT_MODE_CONTRAST = 1;
const int HIGHLIGHT_MODE_ADVANCED = 2;

float getDistance(vec2 coord, float depth) {
  vec4 clipPos = vec4(coord * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  vec4 eyePos = inverseProjectionMatrix * clipPos;
  return length(eyePos.xyz / eyePos.w);
}

vec3 getPenetrationColor(bool isThreeCalibersRule, bool couldHaveRicochet) {
  if (highlightMode == HIGHLIGHT_MODE_ADVANCED && couldHaveRicochet) {
    return vec3(0.0, 1.0, isThreeCalibersRule ? 1.0 : 0.0);
  }

  return vec3(0.0, 1.0, 0.0);
}

// Mirrors tankopedia/splashDamage.ts, but goes negative when armor absorbs it all
float getSplashDamage(float distance, float thickness) {
  float falloff = distance > 0.0 ? distance / explosionRadius : 0.0;

  return SPLASH_DAMAGE_FACTOR * damage * (1.0 - falloff) - SPLASH_ARMOR_FACTOR * thickness;
}

void main() {
  #include <clipping_planes_fragment>

  float thickness = vThickness * thicknessCoefficient;

  vec2 screenCoord = gl_FragCoord.xy / resolution;
  vec4 spacedArmorData = texture2D(spacedArmorBuffer, screenCoord);
  bool isUnderSpacedArmor = spacedArmorData.a != 0.0;

  float viewDistance = length(vViewPosition);
  float angle = acos(clamp(dot(normalize(vNormal), -vViewPosition) / viewDistance, -1.0, 1.0));

  bool threeCalibersRule = caliber > thickness * 3.0 || isUnderSpacedArmor;
  bool couldHaveRicochet = angle >= ricochet;
  float penetrationChance = -1.0;
  float splashChance = 0.0;
  bool didRicochet = false;

  if (!threeCalibersRule && couldHaveRicochet) {
    penetrationChance = 0.0;
    didRicochet = true;
  } else {
    float thicknessRatio = thickness > 0.0 ? caliber / thickness : 0.0;
    bool twoCalibersRule = thicknessRatio > 2.0;
    float finalNorm = twoCalibersRule ? ((1.4 * normalization * caliber) / (2.0 * thickness)) : normalization;
    float finalThickness = thickness / cos(max(0.0, angle - finalNorm));

    // the penetration roll that just gets through, as a share of the shell's
    // own penetration: the roll scales it before any armor takes its share
    float requiredRoll = finalThickness / penetration;

    if (isUnderSpacedArmor) {
      float spacedArmorThickness = spacedArmorData.r * penetration;

      if (isExplosive) {
        float spacedDist = getDistance(screenCoord, texture2D(spacedArmorDepth, screenCoord).r);
        float primaryDist = getDistance(screenCoord, gl_FragCoord.z);
        float distFromArmor = primaryDist - spacedDist;

        if (canSplash) {
          splashChance = step(0.0, getSplashDamage(distFromArmor, finalThickness + spacedArmorThickness));
          penetrationChance = 0.0;
        } else {
          float jetFactor = 1.0 - 0.5 * distFromArmor;
          requiredRoll = jetFactor > 0.0 ? (finalThickness / jetFactor + spacedArmorThickness) / penetration : UNREACHABLE_ROLL;
        }
      } else {
        requiredRoll += spacedArmorData.r;
      }
    }

    if (penetrationChance < 0.0) {
      penetrationChance = clamp((1.0 + RANDOMIZATION_FACTOR - requiredRoll) / (2.0 * RANDOMIZATION_FACTOR), 0.0, 1.0);

      if (canSplash) {
        splashChance = step(0.0, getSplashDamage(0.0, finalThickness));
      }
    }
  }

  float alpha = opaque ? 1.0 : 0.5;
  vec3 baseColor = vec3(1.0, splashChance * GREEN_VALUE, 0.0);

  if (highlightMode == HIGHLIGHT_MODE_ADVANCED && didRicochet) {
    baseColor = vec3(1.0, baseColor.g, 1.0);
  }

  if (highlightMode != HIGHLIGHT_MODE_CLASSIC) {
    float falling = -penetrationChance * penetrationChance + 1.0;
    float gaining = -(penetrationChance - 1.0) * (penetrationChance - 1.0) + 1.0;
    vec3 penColor = getPenetrationColor(threeCalibersRule, couldHaveRicochet);
    gl_FragColor = vec4(falling * baseColor + gaining * penColor, alpha);

    if (inverted) {
      gl_FragColor.rg = gl_FragColor.gr;
    }
  } else {
    float shown = inverted ? penetrationChance : 1.0 - penetrationChance;
    gl_FragColor = vec4(baseColor, shown * alpha);
  }

  gl_FragColor.a *= opacity;
}