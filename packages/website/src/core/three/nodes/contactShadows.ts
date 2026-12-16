import {
  Color,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  NodeMaterial,
  OrthographicCamera,
  PlaneGeometry,
  QuadMesh,
  RenderTarget,
  type Scene,
  type Texture,
  type UniformNode,
  type WebGPURenderer,
} from "three/webgpu";
import { Fn, positionView, texture, uniform, uv, vec2, vec4 } from "three/tsl";

export interface ContactShadowsOptions {
  scale: number;
  width: number;
  height: number;
  near: number;
  far: number;
  opacity: number;
  blur: number;
  resolution: number;
}

// three-stdlib's HorizontalBlurShader and VerticalBlurShader
const BLUR_WEIGHTS = [
  0.051, 0.0918, 0.12245, 0.1531, 0.1633, 0.1531, 0.12245, 0.0918, 0.051,
];

function createBlurMaterial(
  input: Texture,
  step: UniformNode<"float">,
  horizontal: boolean,
) {
  const blur = Fn(() => {
    const map = texture(input);
    const direction = horizontal ? vec2(step, 0) : vec2(0, step);
    const sum = vec4(0).toVar();

    BLUR_WEIGHTS.forEach((weight, index) => {
      sum.addAssign(map.sample(uv().add(direction.mul(index - 4))).mul(weight));
    });

    return sum;
  });
  const material = new NodeMaterial();

  material.depthTest = false;
  material.fragmentNode = blur();

  return material;
}

/**
 * The WebGPU copy of drei's ContactShadows: the scene seen from below, its
 * depth as darkness, blurred twice, on a plane. Draws when update is called.
 */
export class ContactShadows extends Group {
  private renderTarget: RenderTarget;
  private renderTargetBlur: RenderTarget;
  private shadowCamera: OrthographicCamera;
  private depthMaterial: NodeMaterial;
  private horizontalBlur: QuadMesh;
  private verticalBlur: QuadMesh;
  private horizontalStep = uniform(0);
  private verticalStep = uniform(0);
  private blur: number;

  constructor({
    scale,
    near,
    far,
    opacity,
    blur,
    resolution,
    ...size
  }: ContactShadowsOptions) {
    super();

    // drei multiplies the size by its scale
    const width = size.width * scale;
    const height = size.height * scale;

    this.blur = blur;
    this.rotation.x = Math.PI / 2;
    this.renderTarget = new RenderTarget(resolution, resolution);
    this.renderTargetBlur = new RenderTarget(resolution, resolution);
    this.shadowCamera = new OrthographicCamera(
      -width / 2,
      width / 2,
      height / 2,
      -height / 2,
      near,
      far,
    );

    const geometry = new PlaneGeometry(width, height).rotateX(Math.PI / 2);
    const plane = new Mesh(
      geometry,
      new MeshBasicNodeMaterial({
        transparent: true,
        map: this.renderTarget.texture,
        opacity,
        depthWrite: false,
      }),
    );

    plane.scale.set(1, -1, 1);
    plane.rotation.x = -Math.PI / 2;

    this.add(plane, this.shadowCamera);

    // drei's MeshDepthMaterial patch: color darkened by depth, alpha fading
    const depth = positionView.z
      .negate()
      .sub(near)
      .div(far - near);
    const color = uniform(new Color(0x000000));

    this.depthMaterial = new NodeMaterial();
    this.depthMaterial.depthTest = false;
    this.depthMaterial.depthWrite = false;
    this.depthMaterial.fragmentNode = vec4(
      color.mul(depth).mul(2),
      depth.oneMinus(),
    );

    this.horizontalBlur = new QuadMesh(
      createBlurMaterial(this.renderTarget.texture, this.horizontalStep, true),
    );
    this.verticalBlur = new QuadMesh(
      createBlurMaterial(
        this.renderTargetBlur.texture,
        this.verticalStep,
        false,
      ),
    );
  }

  private blurShadows(renderer: WebGPURenderer, blur: number) {
    this.horizontalStep.value = blur / 256;
    this.verticalStep.value = blur / 256;

    renderer.setRenderTarget(this.renderTargetBlur);
    this.horizontalBlur.render(renderer);

    renderer.setRenderTarget(this.renderTarget);
    this.verticalBlur.render(renderer);
  }

  update(renderer: WebGPURenderer, scene: Scene) {
    const background = scene.background;
    const overrideMaterial = scene.overrideMaterial;

    this.visible = false;
    scene.background = null;
    scene.overrideMaterial = this.depthMaterial;

    renderer.setRenderTarget(this.renderTarget);
    renderer.render(scene, this.shadowCamera);

    this.blurShadows(renderer, this.blur);
    this.blurShadows(renderer, this.blur * 0.4);

    renderer.setRenderTarget(null);

    this.visible = true;
    scene.overrideMaterial = overrideMaterial;
    scene.background = background;
  }

  dispose() {
    this.renderTarget.dispose();
    this.renderTargetBlur.dispose();
  }
}
