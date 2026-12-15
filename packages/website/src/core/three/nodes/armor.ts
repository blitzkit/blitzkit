import {
  DepthTexture,
  Matrix4,
  MeshBasicNodeMaterial,
  NodeMaterial,
  RenderTarget,
  Texture,
  Vector2,
  type Blending,
  type Plane,
} from "three/webgpu";
import {
  Fn,
  If,
  acos,
  bool,
  clamp,
  cos,
  dot,
  float,
  getViewPosition,
  max,
  normalLocal,
  positionView,
  screenUV,
  select,
  step,
  texture,
  transformNormalToView,
  uniform,
  varying,
  varyingProperty,
  vec3,
  vec4,
} from "three/tsl";

// the WebGPU copies of the armor GLSL shaders, see PrimaryArmorSceneComponent,
// SpacedArmorSubSpaced and SpacedArmorSubExternal

const EXPLOSION_DAMAGE_FACTOR = 1.1;
const RANDOMIZATION_FACTOR = 0.05;
const GREEN_VALUE = 0.392;
// past the roll's whole range, for shots that can never get through
const UNREACHABLE_ROLL = 2;

// Mirrors HIGHLIGHT_MODE_INDICES in PrimaryArmorSceneComponent
const HIGHLIGHT_MODE_CLASSIC = 0;
const HIGHLIGHT_MODE_ADVANCED = 2;

// Batch keeps each plate's thickness in its instance color's red channel
const batchThickness = varyingProperty("vec3", "vBatchColor").r;

// the vertex shaders' vNormal, normalized again after interpolation
const viewNormal = varying(transformNormalToView(normalLocal.normalize()));

const viewAngle = acos(
  clamp(
    dot(viewNormal.normalize(), positionView.negate()).div(
      positionView.length(),
    ),
    -1,
    1,
  ),
);

/**
 * A depth texture without a render target reads as the one being drawn to,
 * multisampled with antialiasing, so the placeholder gets a single sampled
 * one like spacedArmorRenderTarget
 */
function createDepthPlaceholder() {
  const depthTexture = new DepthTexture(1, 1);

  new RenderTarget(1, 1, { depthTexture });

  return depthTexture;
}

export function createPrimaryArmorMaterial(blending: Blending) {
  const uniforms = {
    thicknessCoefficient: uniform(1),
    penetration: uniform(1),
    caliber: uniform(0),
    ricochet: uniform(0),
    normalization: uniform(0),
    isExplosive: uniform(false),
    canSplash: uniform(false),
    damage: uniform(0),
    explosionRadius: uniform(0),
    highlightMode: uniform(HIGHLIGHT_MODE_CLASSIC, "int"),
    inverted: uniform(false),
    opaque: uniform(false),

    inverseProjectionMatrix: uniform(new Matrix4()),
    // screenUV already knows the size, kept so both copies share an interface
    resolution: uniform(new Vector2()),
    spacedArmorBuffer: texture(new Texture(), screenUV),
    spacedArmorDepth: texture(createDepthPlaceholder(), screenUV),

    opacity: uniform(1),
  };

  const getPenetrationColor = Fn(
    ([isThreeCalibersRule, couldHaveRicochet]: [
      ReturnType<typeof bool>,
      ReturnType<typeof bool>,
    ]) => {
      const color = vec3(0, 1, 0).toVar();

      If(
        uniforms.highlightMode
          .equal(HIGHLIGHT_MODE_ADVANCED)
          .and(couldHaveRicochet),
        () => {
          color.assign(vec3(0, 1, select(isThreeCalibersRule, 1, 0)));
        },
      );

      return color;
    },
  );

  const fragment = Fn(() => {
    const thickness = batchThickness.mul(uniforms.thicknessCoefficient);
    const spacedArmorData = uniforms.spacedArmorBuffer;
    const isUnderSpacedArmor = spacedArmorData.a.notEqual(0);
    const angle = viewAngle;

    const threeCalibersRule = uniforms.caliber
      .greaterThan(thickness.mul(3))
      .or(isUnderSpacedArmor);
    const couldHaveRicochet = angle.greaterThanEqual(uniforms.ricochet);
    const penetrationChance = float(-1).toVar();
    const splashChance = float(0).toVar();
    const didRicochet = bool(false).toVar();

    If(threeCalibersRule.not().and(couldHaveRicochet), () => {
      penetrationChance.assign(0);
      didRicochet.assign(bool(true));
    }).Else(() => {
      const thicknessRatio = select(
        thickness.greaterThan(0),
        uniforms.caliber.div(thickness),
        0,
      );
      const twoCalibersRule = thicknessRatio.greaterThan(2);
      const finalNorm = select(
        twoCalibersRule,
        uniforms.normalization
          .mul(uniforms.caliber)
          .mul(1.4)
          .div(thickness.mul(2)),
        uniforms.normalization,
      );
      const finalThickness = thickness
        .div(cos(max(0, angle.sub(finalNorm))))
        .toVar();
      // the penetration roll that just gets through, as a share of the
      // shell's own penetration: the roll scales it before any armor takes
      // its share
      const requiredRoll = finalThickness.div(uniforms.penetration).toVar();

      If(isUnderSpacedArmor, () => {
        const spacedArmorThickness = spacedArmorData.r.mul(
          uniforms.penetration,
        );

        If(uniforms.isExplosive, () => {
          const spacedDist = getViewPosition(
            screenUV,
            uniforms.spacedArmorDepth.r,
            uniforms.inverseProjectionMatrix,
          ).length();
          const primaryDist = positionView.length();
          const distFromArmor = primaryDist.sub(spacedDist);

          If(uniforms.canSplash, () => {
            const finalDamage = uniforms.damage
              .mul(0.5)
              .mul(distFromArmor.div(uniforms.explosionRadius).oneMinus())
              .sub(
                finalThickness
                  .add(spacedArmorThickness)
                  .mul(EXPLOSION_DAMAGE_FACTOR),
              );

            splashChance.assign(step(0, finalDamage));
            penetrationChance.assign(0);
          }).Else(() => {
            const jetFactor = distFromArmor.mul(0.5).oneMinus();

            requiredRoll.assign(
              select(
                jetFactor.greaterThan(0),
                finalThickness
                  .div(jetFactor)
                  .add(spacedArmorThickness)
                  .div(uniforms.penetration),
                UNREACHABLE_ROLL,
              ),
            );
          });
        }).Else(() => {
          requiredRoll.addAssign(spacedArmorData.r);
        });
      });

      If(penetrationChance.lessThan(0), () => {
        penetrationChance.assign(
          clamp(
            float(1 + RANDOMIZATION_FACTOR)
              .sub(requiredRoll)
              .div(2 * RANDOMIZATION_FACTOR),
            0,
            1,
          ),
        );

        If(uniforms.canSplash, () => {
          const splashDamage = uniforms.damage
            .mul(0.5)
            .sub(finalThickness.mul(EXPLOSION_DAMAGE_FACTOR));

          splashChance.assign(step(0, splashDamage));
        });
      });
    });

    const alpha = select(uniforms.opaque, 1, 0.5);
    const baseColor = vec3(1, splashChance.mul(GREEN_VALUE), 0).toVar();
    const color = vec4(0).toVar();

    If(
      uniforms.highlightMode.equal(HIGHLIGHT_MODE_ADVANCED).and(didRicochet),
      () => {
        baseColor.assign(vec3(1, baseColor.g, 1));
      },
    );

    If(uniforms.highlightMode.notEqual(HIGHLIGHT_MODE_CLASSIC), () => {
      const falling = penetrationChance.mul(penetrationChance).oneMinus();
      const gaining = penetrationChance.oneMinus().pow2().oneMinus();
      const penColor = getPenetrationColor(
        threeCalibersRule,
        couldHaveRicochet,
      );

      color.assign(
        vec4(baseColor.mul(falling).add(penColor.mul(gaining)), alpha),
      );

      If(uniforms.inverted, () => {
        color.assign(vec4(color.g, color.r, color.b, color.a));
      });
    }).Else(() => {
      const shown = select(
        uniforms.inverted,
        penetrationChance,
        penetrationChance.oneMinus(),
      );

      color.assign(vec4(baseColor, shown.mul(alpha)));
    });

    return vec4(color.rgb, color.a.mul(uniforms.opacity));
  });

  // a basic material only for its wireframe, its fragment node replaces the rest
  const material = new MeshBasicNodeMaterial();

  material.fog = false;
  material.transparent = true;
  material.blending = blending;
  material.fragmentNode = fragment();

  return Object.assign(material, { uniforms });
}

export function createSpacedArmorMaterial(blending: Blending) {
  const uniforms = {
    thicknessCoefficient: uniform(1),
    penetration: uniform(1),
    caliber: uniform(0),
    ricochet: uniform(0),
    normalization: uniform(0),
  };

  const fragment = Fn(() => {
    const thickness = batchThickness.mul(uniforms.thicknessCoefficient);
    const angle = viewAngle;
    const threeCalibersRule = uniforms.caliber.greaterThan(thickness.mul(3));
    const color = vec4(1, 0, 0, 1).toVar();

    If(
      threeCalibersRule.not().and(angle.greaterThanEqual(uniforms.ricochet)),
      () => {
        color.assign(vec4(1, 0, 0, 1));
      },
    ).Else(() => {
      const twoCalibersRule = uniforms.caliber
        .greaterThan(thickness.mul(2))
        .and(thickness.greaterThan(0));
      const finalNormalization = select(
        twoCalibersRule,
        uniforms.normalization
          .mul(uniforms.caliber)
          .mul(1.4)
          .div(thickness.mul(2)),
        uniforms.normalization,
      );
      const finalThickness = thickness.div(
        cos(max(0, angle.sub(finalNormalization))),
      );

      color.assign(vec4(finalThickness.div(uniforms.penetration), 0, 0, 1));
    });

    return color;
  });

  const material = new NodeMaterial();

  material.depthTest = true;
  material.depthWrite = false;
  material.blending = blending;
  material.fragmentNode = fragment();

  return Object.assign(material, { uniforms });
}

// an output node keeps the clipping a fragment node would skip, and unlike a
// color node isn't multiplied by the thickness Batch keeps in vBatchColor
export function createExternalArmorMaterial(blending: Blending, clip?: Plane) {
  const uniforms = {
    thickness: uniform(0),
    penetration: uniform(1),
  };
  const material = new MeshBasicNodeMaterial();

  material.fog = false;
  material.depthTest = true;
  material.depthWrite = false;
  material.blending = blending;
  material.outputNode = vec4(
    uniforms.thickness.div(uniforms.penetration),
    0,
    0,
    1,
  );

  if (clip !== undefined) material.clippingPlanes = [clip];

  return Object.assign(material, { uniforms });
}
