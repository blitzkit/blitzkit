import { AdditiveBlending, Color, Sprite, Vector3 } from "three";
import {
  Fn,
  float,
  hash,
  instanceIndex,
  instancedArray,
  max,
  mix,
  normalize,
  uniform,
  vec3,
} from "three/tsl";
import {
  type ComputeNode,
  SpriteNodeMaterial,
  type WebGPURenderer,
} from "three/webgpu";

const SPARK_COUNT = 2 ** 11;
const WORKGROUP_SIZE = 64;
const GRAVITY = 9.81;
const DRAG = 2.5;
const SPREAD = 0.8;
const MIN_SPEED = 1;
const MAX_SPEED = 5;
const MIN_LIFE = 0.25;
const MAX_LIFE = 1;
const SIZE = 0.02;
// frames further apart than this are probably a paused tab, not real time
const MAX_STEP = 1 / 30;

/**
 * A burst of sparks simulated in compute shaders and drawn as instanced
 * sprites, for where a shell lands.
 */
export class ShotSparks {
  readonly object: Sprite;

  private readonly uniforms = createUniforms();
  private readonly spawn: ComputeNode;
  private readonly step: ComputeNode;
  private readonly material = new SpriteNodeMaterial();
  private age = Infinity;

  constructor() {
    const { origin, direction, color, delta, time, seed } = this.uniforms;
    const positions = instancedArray(SPARK_COUNT, "vec3");
    const velocities = instancedArray(SPARK_COUNT, "vec3");
    const random = (salt: number) => hash(instanceIndex.add(seed).add(salt));
    const life = mix(float(MIN_LIFE), float(MAX_LIFE), random(1));
    const remaining = max(float(0), float(1).sub(time.div(life)));

    this.spawn = Fn(() => {
      const scatter = vec3(random(2), random(3), random(4)).mul(2).sub(1);
      const heading = normalize(direction.add(scatter.mul(SPREAD)));
      const speed = mix(float(MIN_SPEED), float(MAX_SPEED), random(5));

      positions.element(instanceIndex).assign(origin);
      velocities.element(instanceIndex).assign(heading.mul(speed));
    })().compute(SPARK_COUNT, [WORKGROUP_SIZE]);

    this.step = Fn(() => {
      const position = positions.element(instanceIndex);
      const velocity = velocities.element(instanceIndex);

      velocity.addAssign(vec3(0, delta.mul(-GRAVITY), 0));
      velocity.mulAssign(max(float(0), float(1).sub(delta.mul(DRAG))));
      position.addAssign(velocity.mul(delta));
    })().compute(SPARK_COUNT, [WORKGROUP_SIZE]);

    this.material.positionNode = positions.toAttribute();
    this.material.colorNode = color;
    this.material.opacityNode = remaining;
    this.material.scaleNode = remaining.mul(SIZE);
    this.material.blending = AdditiveBlending;
    this.material.transparent = true;
    this.material.depthWrite = false;
    this.object = new Sprite(this.material);
    this.object.count = SPARK_COUNT;
    this.object.frustumCulled = false;
    this.object.visible = false;
  }

  burst(
    renderer: WebGPURenderer,
    origin: Vector3,
    direction: Vector3,
    color: Color,
  ) {
    const { uniforms } = this;

    uniforms.origin.value.copy(origin);
    uniforms.direction.value.copy(direction).normalize();
    uniforms.color.value.copy(color);
    uniforms.seed.value = Math.floor(Math.random() * 2 ** 16) * SPARK_COUNT;
    uniforms.time.value = 0;
    this.age = 0;
    this.object.visible = true;
    renderer.compute(this.spawn);
  }

  // whether the sparks are still alive, and so need another frame
  update(renderer: WebGPURenderer, delta: number) {
    if (this.age > MAX_LIFE) {
      this.object.visible = false;
      return false;
    }

    const step = Math.min(delta, MAX_STEP);

    this.age += step;
    this.uniforms.delta.value = step;
    this.uniforms.time.value = this.age;
    renderer.compute(this.step);

    return true;
  }

  dispose() {
    this.spawn.dispose();
    this.step.dispose();
    this.material.dispose();
  }
}

function createUniforms() {
  const origin = new Vector3();
  const direction = new Vector3();
  const color = new Color();

  return {
    origin: uniform(origin),
    direction: uniform(direction),
    color: uniform(color),
    delta: uniform(0),
    time: uniform(0),
    seed: uniform(0, "uint"),
  };
}
