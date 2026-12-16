import { ShellType } from "@blitzkit/protos";
import {
  type Blending,
  type Camera,
  Material,
  Matrix4,
  Mesh,
  NoColorSpace,
  Scene,
  Vector2,
  Vector3,
} from "three";
import {
  Break,
  Fn,
  If,
  Loop,
  abs,
  acos,
  bool,
  clamp,
  cos,
  cross,
  distance,
  dot,
  float,
  instanceIndex,
  int,
  max,
  min,
  normalize,
  screenUV,
  select,
  sin,
  sqrt,
  storage,
  texture,
  textureStore,
  uint,
  uniform,
  uvec2,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import {
  type ComputeNode,
  MeshBasicNodeMaterial,
  type Node,
  QuadMesh,
  StorageBufferAttribute,
  StorageTexture,
  type WebGPURenderer,
} from "three/webgpu";
import { ArmorType } from "../../../components/SpacedArmorScene";
import type {
  ArmorUserData,
  ExternalModuleVariant,
} from "../../../components/SpacedArmorSceneComponent";
import type { ArmorShotParameters } from "../../blitzkit/armorShot";
import { BVH_NODE_STRIDE, LEAF_COUNT_BITS, buildBvh } from "../bvh";

// a triangle is seven vec4s: a.xyz + type, b.xyz + thickness, c.xyz + tag,
// clip plane, then the three vertex normals
const TRIANGLE_VEC4S = 7;
const TRIANGLE_STRIDE = TRIANGLE_VEC4S * 4;
const TAG_VARIANT_BITS = 2;
// a plane every point is in front of, for plates without one
const NO_CLIP = [0, 0, 0, 1];

const VARIANT_CODES = new Map<ExternalModuleVariant, number>([
  ["gun", 1],
  ["track", 2],
]);

const WORKGROUP_SIZE = 64;
export const AIM_SAMPLE_COUNT = 2 ** 9;
// spreads a Vogel spiral's samples evenly over its circle
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
// the layers one leg of a shot looks at, duplicates included
const MAX_HITS = 16;
const MAX_TRAVERSAL_STEPS = 2 ** 12;
const HIT_EPSILON = 1e-4;
const FAR = 1e9;
const MIN_DIRECTION = 1e-8;

// mirrors PENETRATION_RANDOMIZATION in SpacedArmorSceneComponent
const PENETRATION_RANDOMIZATION = 0.05;
const RICOCHET_PENETRATION_FACTOR = 0.75;
const HEAT_DISTANCE_LOSS = 0.5;
const EXPLOSION_DAMAGE_FACTOR = 1.1;
const SPLASH_GREEN = 0.392;

// mirrors HIGHLIGHT_MODE_INDICES in PrimaryArmorSceneComponent
const HIGHLIGHT_MODE_CLASSIC = 0;
const HIGHLIGHT_MODE_ADVANCED = 2;

interface ArmorTracerKernels {
  screen: ComputeNode;
  aim: ComputeNode;
}

// rays parallel to direction through a circle of radius around origin
export interface ArmorTracerAim {
  origin: Vector3;
  direction: Vector3;
  right: Vector3;
  up: Vector3;
  radius: number;
}

// averages over the samples: chances, and the share with a primary plate on
export interface ArmorTracerAimResult {
  penetration: number;
  splash: number;
  onArmor: number;
}

export interface ArmorTracerDisplay {
  highlightMode: number;
  inverted: boolean;
  opaque: boolean;
  opacity: number;
}

const vertexA = new Vector3();
const vertexB = new Vector3();
const vertexC = new Vector3();
const normalA = new Vector3();
const normalB = new Vector3();
const normalC = new Vector3();
const drawingBufferSize = new Vector2();

// keeps the slab test away from infinities
function awayFromZero(value: Node<"float">) {
  return select(
    abs(value).lessThan(MIN_DIRECTION),
    float(MIN_DIRECTION),
    value,
  );
}

function createUniforms() {
  const cameraWorld = new Matrix4();
  const projectionInverse = new Matrix4();
  const aimOrigin = new Vector3();
  const aimDirection = new Vector3();
  const aimRight = new Vector3();
  const aimUp = new Vector3();

  return {
    cameraWorld: uniform(cameraWorld),
    projectionInverse: uniform(projectionInverse),
    width: uniform(1, "int"),
    pixelCount: uniform(1, "int"),
    nodeCount: uniform(0, "int"),

    aimOrigin: uniform(aimOrigin),
    aimDirection: uniform(aimDirection),
    aimRight: uniform(aimRight),
    aimUp: uniform(aimUp),
    aimRadius: uniform(0),

    isHe: uniform(false, "bool"),
    isHeat: uniform(false, "bool"),
    caliber: uniform(0),
    penetration: uniform(0),
    ricochet: uniform(0),
    normalization: uniform(0),
    damage: uniform(0),
    explosionRadius: uniform(0),
    thicknessCoefficient: uniform(1),

    highlightMode: uniform(0, "int"),
    inverted: uniform(false, "bool"),
    opaque: uniform(false, "bool"),
    opacity: uniform(1),
  };
}

function nextCapacity(count: number) {
  return 2 ** Math.ceil(Math.log2(Math.max(count, 1)));
}

/**
 * Traces SpacedArmorSceneComponent's shoot on the GPU for every pixel of the
 * view, through the same proxies its raycasts hit, so a pixel shows what a
 * click on it would report. It folds the randomized penetration into one
 * pass: each layer leaves the remaining penetration an affine function of the
 * roll, so a pixel penetrates above the highest roll any of its layers needs.
 */
export class ArmorTracer {
  private nodeCapacity = 0;
  private triangleCapacity = 0;
  private nodeAttribute!: StorageBufferAttribute;
  private triangleAttribute!: StorageBufferAttribute;
  private kernels: ArmorTracerKernels | null = null;
  private signature = NaN;
  private readonly output = new StorageTexture(1, 1);
  private readonly quad: QuadMesh;
  private readonly material = new MeshBasicNodeMaterial();
  private readonly aimSamples: StorageBufferAttribute;
  private readonly uniforms = createUniforms();

  constructor(blending: Blending) {
    const sample = texture(this.output, screenUV);
    const aimSamples = new Float32Array(AIM_SAMPLE_COUNT * 4);

    this.aimSamples = new StorageBufferAttribute(aimSamples, 4);
    this.output.colorSpace = NoColorSpace;
    this.material.colorNode = sample.rgb;
    this.material.opacityNode = sample.a;
    this.material.transparent = true;
    this.material.depthTest = false;
    this.material.depthWrite = false;
    this.material.blending = blending;
    this.quad = new QuadMesh(this.material);
  }

  // rebuilds the plates when any of them moved, came or went
  update(scene: Scene) {
    const proxies: Mesh[] = [];
    let signature = 0;

    scene.updateMatrixWorld();
    scene.traverse((object) => {
      if (!(object instanceof Mesh) || !("type" in object.userData)) return;

      proxies.push(object);
    });

    for (let index = 0; index < proxies.length; index++) {
      const { elements } = proxies[index].matrixWorld;
      const weight = index + 1;

      signature += weight * proxies[index].geometry.id;

      for (let element = 0; element < 16; element++) {
        signature += weight * (element + 1) * elements[element];
      }
    }

    if (signature === this.signature) return;

    this.signature = signature;
    this.build(proxies);
  }

  private build(proxies: Mesh[]) {
    let triangleCount = 0;

    for (const proxy of proxies) {
      const { index, attributes } = proxy.geometry;

      triangleCount +=
        (index === null ? attributes.position.count : index.count) / 3;
    }

    const positions = new Float32Array(triangleCount * 9);
    const normals = new Float32Array(triangleCount * 9);
    const data = new Float32Array(triangleCount * 7);
    let triangle = 0;

    for (let meshIndex = 0; meshIndex < proxies.length; meshIndex++) {
      const proxy = proxies[meshIndex];
      const userData = proxy.userData as ArmorUserData;
      const { index, attributes } = proxy.geometry;
      const vertexCount =
        index === null ? attributes.position.count : index.count;
      const variant =
        userData.type === ArmorType.External
          ? VARIANT_CODES.get(userData.variant)!
          : 0;
      const tag = meshIndex * 2 ** TAG_VARIANT_BITS + variant;
      const { clippingPlanes } = proxy.material as Material;
      const clip =
        clippingPlanes === null || clippingPlanes.length === 0
          ? NO_CLIP
          : [...clippingPlanes[0].normal.toArray(), clippingPlanes[0].constant];
      // keeps the world winding the local one when the transform mirrors
      const mirrored = proxy.matrixWorld.determinant() < 0;

      for (let vertex = 0; vertex < vertexCount; vertex += 3) {
        const a = index === null ? vertex : index.getX(vertex);
        const b = index === null ? vertex + 1 : index.getX(vertex + 1);
        const c = index === null ? vertex + 2 : index.getX(vertex + 2);

        vertexA.fromBufferAttribute(attributes.position, a);
        vertexB.fromBufferAttribute(attributes.position, mirrored ? c : b);
        vertexC.fromBufferAttribute(attributes.position, mirrored ? b : c);
        normalA
          .fromBufferAttribute(attributes.normal, a)
          .transformDirection(proxy.matrixWorld)
          .toArray(normals, triangle * 9);
        normalB
          .fromBufferAttribute(attributes.normal, mirrored ? c : b)
          .transformDirection(proxy.matrixWorld)
          .toArray(normals, triangle * 9 + 3);
        normalC
          .fromBufferAttribute(attributes.normal, mirrored ? b : c)
          .transformDirection(proxy.matrixWorld)
          .toArray(normals, triangle * 9 + 6);
        vertexA
          .applyMatrix4(proxy.matrixWorld)
          .toArray(positions, triangle * 9);
        vertexB
          .applyMatrix4(proxy.matrixWorld)
          .toArray(positions, triangle * 9 + 3);
        vertexC
          .applyMatrix4(proxy.matrixWorld)
          .toArray(positions, triangle * 9 + 6);
        data.set(
          [userData.type, userData.thickness, tag, ...clip],
          triangle * 7,
        );

        triangle++;
      }
    }

    const bvh = buildBvh(positions);

    this.reserve(bvh.nodeCount, triangleCount);
    this.nodeAttribute.array.set(bvh.nodes);

    const triangles = this.triangleAttribute.array as Float32Array;

    for (let slot = 0; slot < triangleCount; slot++) {
      const source = bvh.order[slot];
      const target = slot * TRIANGLE_STRIDE;

      triangles.set(positions.subarray(source * 9, source * 9 + 3), target);
      triangles[target + 3] = data[source * 7];
      triangles.set(
        positions.subarray(source * 9 + 3, source * 9 + 6),
        target + 4,
      );
      triangles[target + 7] = data[source * 7 + 1];
      triangles.set(
        positions.subarray(source * 9 + 6, source * 9 + 9),
        target + 8,
      );
      triangles[target + 11] = data[source * 7 + 2];
      triangles.set(data.subarray(source * 7 + 3, source * 7 + 7), target + 12);
      triangles.set(normals.subarray(source * 9, source * 9 + 3), target + 16);
      triangles.set(
        normals.subarray(source * 9 + 3, source * 9 + 6),
        target + 20,
      );
      triangles.set(
        normals.subarray(source * 9 + 6, source * 9 + 9),
        target + 24,
      );
    }

    this.nodeAttribute.needsUpdate = true;
    this.triangleAttribute.needsUpdate = true;
    this.uniforms.nodeCount.value = bvh.nodeCount;
  }

  // storage only grows, and growing builds the kernel again
  private reserve(nodeCount: number, triangleCount: number) {
    if (
      nodeCount <= this.nodeCapacity &&
      triangleCount <= this.triangleCapacity
    ) {
      return;
    }

    this.nodeCapacity = nextCapacity(nodeCount);
    this.triangleCapacity = nextCapacity(triangleCount);

    const nodeArray = new Float32Array(this.nodeCapacity * BVH_NODE_STRIDE);
    const triangleArray = new Float32Array(
      this.triangleCapacity * TRIANGLE_STRIDE,
    );

    this.nodeAttribute = new StorageBufferAttribute(nodeArray, 4);
    this.triangleAttribute = new StorageBufferAttribute(triangleArray, 4);
    this.kernels?.screen.dispose();
    this.kernels?.aim.dispose();
    this.kernels = this.createKernels();
  }

  private createKernels() {
    const {
      cameraWorld,
      projectionInverse,
      width,
      pixelCount,
      nodeCount,
      isHe,
      isHeat,
      caliber,
      penetration,
      ricochet,
      normalization,
      damage,
      explosionRadius,
      thicknessCoefficient,
      aimOrigin,
      aimDirection,
      aimRight,
      aimUp,
      aimRadius,
      highlightMode,
      inverted,
      opaque,
      opacity,
    } = this.uniforms;
    const nodes = storage(
      this.nodeAttribute,
      "vec4",
      this.nodeCapacity * 2,
    ).toReadOnly();
    const triangles = storage(
      this.triangleAttribute,
      "vec4",
      this.triangleCapacity * TRIANGLE_VEC4S,
    ).toReadOnly();
    const output = this.output;
    const aimSamples = storage(this.aimSamples, "vec4", AIM_SAMPLE_COUNT);

    // the nearest front face past tMin that its clipping plane keeps
    const closestHit = Fn(
      ([origin, direction, inverseDirection, tMin]: [
        Node<"vec3">,
        Node<"vec3">,
        Node<"vec3">,
        Node<"float">,
      ]) => {
        const bestT = float(FAR).toVar();
        const bestTriangle = int(-1).toVar();
        const bestU = float(0).toVar();
        const bestV = float(0).toVar();
        const node = int(0).toVar();
        const steps = int(0).toVar();

        Loop(
          // a bool makes it a while loop, which three's types leave out
          node
            .lessThan(nodeCount)
            .and(steps.lessThan(MAX_TRAVERSAL_STEPS)) as unknown as Node<"int">,
          () => {
            steps.addAssign(1);

            const lower = nodes.element(node.mul(2)).toVar();
            const upper = nodes.element(node.mul(2).add(1)).toVar();
            const t0 = lower.xyz.sub(origin).mul(inverseDirection).toVar();
            const t1 = upper.xyz.sub(origin).mul(inverseDirection).toVar();
            const near = min(t0, t1).toVar();
            const far = max(t0, t1).toVar();
            const tNear = max(max(near.x, near.y), near.z);
            const tFar = min(min(far.x, far.y), far.z);
            const hit = tNear
              .lessThanEqual(tFar)
              .and(tFar.greaterThanEqual(tMin))
              .and(tNear.lessThanEqual(bestT))
              .toVar();

            If(hit.and(upper.w.lessThan(0)), () => {
              node.addAssign(1);
            }).Else(() => {
              If(hit, () => {
                const code = int(upper.w).toVar();
                const first = code.shiftRight(LEAF_COUNT_BITS);
                const count = code.bitAnd(2 ** LEAF_COUNT_BITS - 1);

                Loop(count, ({ i }) => {
                  const triangle = first.add(i).toVar();
                  const base = triangle.mul(TRIANGLE_VEC4S);
                  const a = triangles.element(base).xyz.toVar();
                  const edge1 = triangles
                    .element(base.add(1))
                    .xyz.sub(a)
                    .toVar();
                  const edge2 = triangles
                    .element(base.add(2))
                    .xyz.sub(a)
                    .toVar();
                  const p = cross(direction, edge2).toVar();
                  const determinant = dot(edge1, p).toVar();

                  // front faces only, like the proxies' FrontSide raycasts
                  If(determinant.greaterThan(0), () => {
                    const inverseDeterminant = float(1).div(determinant);
                    const s = origin.sub(a).toVar();
                    const q = cross(s, edge1).toVar();
                    const u = dot(s, p).mul(inverseDeterminant).toVar();
                    const v = dot(direction, q).mul(inverseDeterminant).toVar();
                    const t = dot(edge2, q).mul(inverseDeterminant).toVar();
                    const clip = triangles.element(base.add(3)).toVar();
                    const point = origin.add(direction.mul(t));
                    const kept = dot(clip.xyz, point)
                      .add(clip.w)
                      .greaterThanEqual(0);

                    If(
                      u
                        .greaterThanEqual(0)
                        .and(v.greaterThanEqual(0))
                        .and(u.add(v).lessThanEqual(1))
                        .and(t.greaterThan(tMin))
                        .and(t.lessThan(bestT))
                        .and(kept),
                      () => {
                        bestT.assign(t);
                        bestTriangle.assign(triangle);
                        bestU.assign(u);
                        bestV.assign(v);
                      },
                    );
                  });
                });
              });

              node.assign(int(lower.w));
            });
          },
        );

        return vec4(bestT, float(bestTriangle), bestU, bestV);
      },
    );

    /**
     * shoot from SpacedArmorSceneComponent, for one ray: x is the
     * penetration chance, y the splash chance, z flags (1 ricochet, 2 three
     * calibers rule, 4 could ricochet) and w whether a primary plate is on
     * the ray at all
     */
    const createTraceShot = (matchShader: boolean) =>
      Fn(([rayOrigin, rayDirection]: [Node<"vec3">, Node<"vec3">]) => {
        // shoot measures every angle against the first ray, even a ricochet's
        const towardsShooter = rayDirection.negate().toVar();
        const legOrigin = vec3(rayOrigin).toVar();
        const legDirection = vec3(rayDirection).toVar();
        const nextOrigin = vec3(0).toVar();
        const nextDirection = vec3(0).toVar();

        // the remaining penetration is slope * roll + offset
        const slope = penetration.toVar();
        const offset = float(0).toVar();
        const threshold = float(-FAR).toVar();
        const blocked = bool(false).toVar();

        const ricocheted = bool(false).toVar();
        const primaryRicocheted = bool(false).toVar();
        const drawn = bool(false).toVar();
        const finalPrimary = bool(false).toVar();
        const threeCalibers = bool(false).toVar();
        const couldRicochet = bool(false).toVar();

        const layerCount = int(0).toVar();
        const firstPoint = vec3(0).toVar();
        const lastPoint = vec3(0).toVar();
        const spacedThickness = float(0).toVar();
        const primaryThickness = float(0).toVar();
        const highestRoll = float(1 + PENETRATION_RANDOMIZATION);

        Loop(2, ({ i }) => {
          // a var, since every loop's counter is called i in WGSL
          const leg = int(i).toVar();

          If(leg.equal(1).and(ricocheted.not()), () => {
            Break();
          });

          If(leg.equal(1), () => {
            legOrigin.assign(nextOrigin);
            legDirection.assign(nextDirection);
          });

          const allowRicochet = leg.equal(0);
          const safeDirection = vec3(
            awayFromZero(legDirection.x),
            awayFromZero(legDirection.y),
            awayFromZero(legDirection.z),
          );
          const inverseDirection = vec3(1).div(safeDirection).toVar();
          const tCursor = float(0).toVar();
          const index = int(0).toVar();
          const legDone = bool(false).toVar();
          // only looking for whether a primary plate is further on
          const probing = bool(false).toVar();
          const gunSeen = bool(false).toVar();
          const trackSeen = bool(false).toVar();
          const seenMeshes = [
            int(-1).toVar(),
            int(-1).toVar(),
            int(-1).toVar(),
            int(-1).toVar(),
          ];
          const legPoint = vec3(0).toVar();

          Loop(MAX_HITS, () => {
            If(legDone, () => {
              Break();
            });

            const hit = closestHit(
              legOrigin,
              legDirection,
              inverseDirection,
              tCursor,
            ).toVar();

            If(hit.y.lessThan(0), () => {
              legDone.assign(bool(true));
            }).Else(() => {
              tCursor.assign(hit.x.add(HIT_EPSILON));

              const base = int(hit.y).mul(TRIANGLE_VEC4S);
              const a = triangles.element(base).toVar();
              const b = triangles.element(base.add(1)).toVar();
              const c = triangles.element(base.add(2)).toVar();
              const type = int(a.w).toVar();
              const thickness = b.w.mul(thicknessCoefficient).toVar();
              const tag = int(c.w).toVar();
              const variant = tag.bitAnd(2 ** TAG_VARIANT_BITS - 1);
              const mesh = tag.shiftRight(TAG_VARIANT_BITS).toVar();
              const point = legOrigin.add(legDirection.mul(hit.x)).toVar();
              // the interpolated vertex normal, like the raycast and shader
              const surface = triangles
                .element(base.add(4))
                .xyz.mul(hit.z.add(hit.w).oneMinus())
                .add(triangles.element(base.add(5)).xyz.mul(hit.z))
                .add(triangles.element(base.add(6)).xyz.mul(hit.w))
                .toVar();
              const normal = normalize(surface).toVar();
              const angle = acos(clamp(dot(normal, towardsShooter), -1, 1));
              const isPrimary = type.equal(ArmorType.Primary);
              const isExternal = type.equal(ArmorType.External);
              // R3F keeps one intersection per mesh and shoot one per module
              const duplicate = select(
                isExternal,
                variant
                  .equal(VARIANT_CODES.get("gun")!)
                  .and(gunSeen)
                  .or(
                    variant.equal(VARIANT_CODES.get("track")!).and(trackSeen),
                  ),
                seenMeshes
                  .map((seen) => seen.equal(mesh))
                  .reduce((any, next) => any.or(next)),
              );

              If(probing, () => {
                If(isPrimary, () => {
                  drawn.assign(bool(true));
                  couldRicochet.assign(angle.greaterThanEqual(ricochet));
                  threeCalibers.assign(bool(true));
                  legDone.assign(bool(true));
                });
              }).ElseIf(duplicate.not(), () => {
                If(isHeat.and(index.greaterThan(0)), () => {
                  const factor = float(1)
                    .sub(distance(legPoint, point).mul(HEAT_DISTANCE_LOSS))
                    .toVar();

                  If(factor.lessThanEqual(0), () => {
                    blocked.assign(bool(true));
                  });

                  slope.mulAssign(factor);
                  offset.mulAssign(factor);
                });

                // the jet dying on the primary itself still draws it, at 0%
                If(blocked.and(isPrimary), () => {
                  drawn.assign(bool(true));
                  couldRicochet.assign(angle.greaterThanEqual(ricochet));
                  threeCalibers.assign(bool(true));
                  legDone.assign(bool(true));
                });

                If(blocked.not(), () => {
                  If(isExternal, () => {
                    offset.subAssign(thickness);
                    threshold.assign(
                      max(threshold, offset.negate().div(slope)),
                    );
                    spacedThickness.addAssign(thickness);
                    gunSeen.assign(
                      gunSeen.or(variant.equal(VARIANT_CODES.get("gun")!)),
                    );
                    trackSeen.assign(
                      trackSeen.or(variant.equal(VARIANT_CODES.get("track")!)),
                    );
                  }).Else(() => {
                    const layerThreeCalibers = caliber
                      .greaterThan(thickness.mul(3))
                      .or(index.greaterThan(0))
                      .or(allowRicochet.not())
                      .toVar();
                    const twoCalibers = caliber.greaterThan(thickness.mul(2));
                    const finalNormalization = select(
                      twoCalibers,
                      normalization.mul(caliber).mul(1.4).div(thickness.mul(2)),
                      normalization,
                    );
                    const finalThickness = thickness
                      .div(cos(max(0, angle.sub(finalNormalization))))
                      .toVar();
                    const layerCouldRicochet = angle
                      .greaterThanEqual(ricochet)
                      .toVar();

                    If(layerThreeCalibers.not().and(layerCouldRicochet), () => {
                      ricocheted.assign(bool(true));
                      slope.mulAssign(RICOCHET_PENETRATION_FACTOR);
                      offset.mulAssign(RICOCHET_PENETRATION_FACTOR);
                      threeCalibers.assign(layerThreeCalibers);
                      couldRicochet.assign(layerCouldRicochet);
                      nextOrigin.assign(point);
                      nextDirection.assign(
                        normalize(
                          legDirection.sub(
                            surface.mul(dot(legDirection, surface).mul(2)),
                          ),
                        ),
                      );

                      If(isPrimary, () => {
                        drawn.assign(bool(true));
                        legDone.assign(bool(true));
                        primaryRicocheted.assign(bool(true));
                      }).Else(() => {
                        probing.assign(bool(true));
                      });
                    }).Else(() => {
                      offset.subAssign(finalThickness);
                      threshold.assign(
                        max(threshold, offset.negate().div(slope)),
                      );

                      If(isPrimary, () => {
                        finalPrimary.assign(bool(true));
                        primaryThickness.assign(finalThickness);
                        legDone.assign(bool(true));

                        If(leg.equal(0), () => {
                          drawn.assign(bool(true));
                          threeCalibers.assign(layerThreeCalibers);
                          couldRicochet.assign(layerCouldRicochet);
                        });
                      }).Else(() => {
                        const placed = bool(false).toVar();

                        spacedThickness.addAssign(finalThickness);

                        for (const seen of seenMeshes) {
                          If(placed.not().and(seen.equal(-1)), () => {
                            seen.assign(mesh);
                            placed.assign(bool(true));
                          });
                        }
                      });
                    });
                  });
                });

                If(index.equal(0).and(leg.equal(0)), () => {
                  firstPoint.assign(point);
                });

                legPoint.assign(point);
                lastPoint.assign(point);
                index.addAssign(1);
                layerCount.addAssign(1);

                // nothing further changes the outcome, only whether it is drawn
                If(
                  isHe
                    .not()
                    .and(legDone.not())
                    .and(blocked.or(threshold.greaterThanEqual(highestRoll))),
                  () => {
                    If(leg.equal(0), () => {
                      probing.assign(bool(true));
                    }).Else(() => {
                      legDone.assign(bool(true));
                    });
                  },
                );
              });
            });
          });
        });

        const rollChance = clamp(
          float(highestRoll)
            .sub(threshold)
            .div(2 * PENETRATION_RANDOMIZATION),
          0,
          1,
        );
        const penetrationChance = select(
          blocked.or(finalPrimary.not()),
          float(0),
          select(isHe.and(layerCount.greaterThan(1)), float(0), rollChance),
        );
        const directSplash = damage
          .mul(0.5)
          .sub(primaryThickness.mul(EXPLOSION_DAMAGE_FACTOR));
        const spacedSplash = damage
          .mul(0.5)
          .mul(
            float(1).sub(distance(firstPoint, lastPoint).div(explosionRadius)),
          )
          .sub(
            primaryThickness
              .add(min(penetration, spacedThickness))
              .mul(EXPLOSION_DAMAGE_FACTOR),
          );
        const splashDamage = select(
          layerCount.greaterThan(1),
          spacedSplash,
          directSplash,
        );
        const splashChance = select(
          isHe.and(drawn).and(splashDamage.greaterThan(0)),
          float(1),
          float(0),
        );
        const flags = select(
          matchShader ? primaryRicocheted : ricocheted,
          float(1),
          float(0),
        )
          .add(select(threeCalibers, float(2), float(0)))
          .add(select(couldRicochet, float(4), float(0)));

        return vec4(
          penetrationChance,
          splashChance,
          flags,
          select(drawn, float(1), float(0)),
        );
      });

    // the primary armor fragment shader's colors
    const colorize = Fn(([result]: [Node<"vec4">]) => {
      const chance = result.x;
      const flags = int(result.z);
      const didRicochet = flags.bitAnd(1).notEqual(0);
      const isThreeCalibers = flags.bitAnd(2).notEqual(0);
      const isCouldRicochet = flags.bitAnd(4).notEqual(0);
      const advanced = highlightMode.equal(HIGHLIGHT_MODE_ADVANCED);
      const alpha = select(opaque, float(1), float(0.5));
      const splashColor = vec3(1, result.y.mul(SPLASH_GREEN), 0);
      const baseColor = select(
        advanced.and(didRicochet),
        vec3(1, splashColor.g, 1),
        splashColor,
      );
      const penetrationColor = select(
        advanced.and(isCouldRicochet),
        vec3(0, 1, select(isThreeCalibers, float(1), float(0))),
        vec3(0, 1, 0),
      );
      const falling = chance.mul(chance).negate().add(1);
      const gaining = chance.sub(1).mul(chance.sub(1)).negate().add(1);
      const blended = baseColor
        .mul(falling)
        .add(penetrationColor.mul(gaining))
        .toVar();
      const contrast = vec4(select(inverted, blended.yxz, blended), alpha);
      const shown = select(inverted, chance, chance.oneMinus());
      const classic = vec4(baseColor, shown.mul(alpha));
      const color = select(
        highlightMode.equal(HIGHLIGHT_MODE_CLASSIC),
        classic,
        contrast,
      );

      return select(
        result.w.greaterThan(0),
        vec4(color.rgb, color.a.mul(opacity)),
        vec4(0),
      );
    });

    // the highlight's screen buffer can't follow a ricochet off spaced armor,
    // so it only colors a ricochet off the primary itself
    const shaderTraceShot = createTraceShot(true);
    const raycastTraceShot = createTraceShot(false);

    const unproject = Fn(([ndc]: [Node<"vec3">]) => {
      const view = projectionInverse.mul(vec4(ndc, 1)).toVar();

      return cameraWorld.mul(vec4(view.xyz.div(view.w), 1)).xyz;
    });

    const screen = Fn(() => {
      const pixel = int(instanceIndex);

      If(pixel.lessThan(pixelCount), () => {
        const height = pixelCount.div(width);
        const x = pixel.mod(width);
        const y = pixel.div(width);
        const ndc = vec2(
          float(x).add(0.5).div(float(width)).mul(2).sub(1),
          float(1).sub(float(y).add(0.5).div(float(height)).mul(2)),
        ).toVar();
        const origin = unproject(vec3(ndc, 0)).toVar();
        const direction = normalize(
          unproject(vec3(ndc, 0.5)).sub(origin),
        ).toVar();
        const result = shaderTraceShot(origin, direction).toVar();

        textureStore(
          output,
          uvec2(uint(x), uint(y)),
          colorize(result),
        ).toWriteOnly();
      });
    })().compute(1, [WORKGROUP_SIZE]);

    const aim = Fn(() => {
      const sample = int(instanceIndex);

      If(sample.lessThan(AIM_SAMPLE_COUNT), () => {
        const radius = aimRadius.mul(
          sqrt(float(sample).add(0.5).div(AIM_SAMPLE_COUNT)),
        );
        const theta = float(sample).mul(GOLDEN_ANGLE).toVar();
        const origin = aimOrigin
          .add(aimRight.mul(cos(theta).mul(radius)))
          .add(aimUp.mul(sin(theta).mul(radius)))
          .toVar();
        const result = raycastTraceShot(origin, aimDirection).toVar();

        aimSamples.element(sample).assign(result);
      });
    })().compute(AIM_SAMPLE_COUNT, [WORKGROUP_SIZE]);

    return { screen, aim } satisfies ArmorTracerKernels;
  }

  private applyShot(shot: ArmorShotParameters) {
    const { uniforms } = this;

    uniforms.isHe.value = shot.shellType === ShellType.SHELL_TYPE_HE;
    uniforms.isHeat.value = shot.shellType === ShellType.SHELL_TYPE_HEAT;
    uniforms.caliber.value = shot.caliber;
    uniforms.penetration.value = shot.penetration;
    uniforms.ricochet.value = shot.ricochet;
    uniforms.normalization.value = shot.normalization;
    uniforms.damage.value = shot.damage;
    uniforms.explosionRadius.value = shot.explosionRadius;
    uniforms.thicknessCoefficient.value = shot.thicknessCoefficient;
  }

  trace(
    renderer: WebGPURenderer,
    camera: Camera,
    shot: ArmorShotParameters,
    display: ArmorTracerDisplay,
  ) {
    if (this.kernels === null) return;

    renderer.getDrawingBufferSize(drawingBufferSize);

    const { uniforms } = this;
    const width = Math.max(1, drawingBufferSize.x);
    const height = Math.max(1, drawingBufferSize.y);

    this.output.setSize(width, height, 1);
    this.applyShot(shot);
    uniforms.cameraWorld.value.copy(camera.matrixWorld);
    uniforms.projectionInverse.value.copy(camera.projectionMatrixInverse);
    uniforms.width.value = width;
    uniforms.pixelCount.value = width * height;
    uniforms.highlightMode.value = display.highlightMode;
    uniforms.inverted.value = display.inverted;
    uniforms.opaque.value = display.opaque;
    uniforms.opacity.value = display.opacity;
    this.kernels.screen.count = width * height;
    renderer.compute(this.kernels.screen);
  }

  render(renderer: WebGPURenderer) {
    if (this.kernels === null) return;

    this.quad.render(renderer);
  }

  // shoots AIM_SAMPLE_COUNT shells spread over the aim's circle
  async sample(
    renderer: WebGPURenderer,
    aim: ArmorTracerAim,
    shot: ArmorShotParameters,
  ) {
    if (this.kernels === null) return null;

    const { uniforms } = this;

    this.applyShot(shot);
    uniforms.aimOrigin.value.copy(aim.origin);
    uniforms.aimDirection.value.copy(aim.direction);
    uniforms.aimRight.value.copy(aim.right);
    uniforms.aimUp.value.copy(aim.up);
    uniforms.aimRadius.value = aim.radius;
    renderer.compute(this.kernels.aim);

    const buffer = await renderer.getArrayBufferAsync(this.aimSamples);
    const samples = new Float32Array(buffer);
    let penetration = 0;
    let splash = 0;
    let onArmor = 0;

    for (let sample = 0; sample < AIM_SAMPLE_COUNT; sample++) {
      penetration += samples[sample * 4];
      splash += samples[sample * 4 + 1];
      onArmor += samples[sample * 4 + 3];
    }

    return {
      penetration: penetration / AIM_SAMPLE_COUNT,
      splash: splash / AIM_SAMPLE_COUNT,
      onArmor: onArmor / AIM_SAMPLE_COUNT,
    } satisfies ArmorTracerAimResult;
  }

  dispose() {
    this.kernels?.screen.dispose();
    this.kernels?.aim.dispose();
    this.output.dispose();
    this.material.dispose();
  }
}
