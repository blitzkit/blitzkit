import {
  Color,
  CustomBlending,
  LinearSRGBColorSpace,
  MeshBasicNodeMaterial,
  NoToneMapping,
  OneFactor,
  OneMinusSrcAlphaFactor,
  QuadMesh,
  RenderTarget,
  Vector2,
  type Camera,
  type Scene,
  type WebGPURenderer,
} from "three/webgpu";

/**
 * Draws the armor onto the canvas after the scene's tone mapping and sRGB
 * encoding, the way the GLSL armor blends onto the already encoded scene.
 * three r187 gives a pass straight to the canvas the renderer's MSAA buffer,
 * which holds none of the encoded scene and replaces it when it resolves, so
 * the armor draws to a target of its own, and a quad, which three always
 * draws without MSAA, blends that onto the canvas.
 */
export class ArmorCompositor {
  private target: RenderTarget;
  private material: MeshBasicNodeMaterial;
  private quad: QuadMesh;
  private size = new Vector2();
  private clearColor = new Color();

  constructor(renderer: WebGPURenderer) {
    this.target = new RenderTarget(1, 1, { samples: renderer.samples });
    // the target holds the armor blended onto nothing, so already
    // premultiplied, which premultipliedAlpha would do again
    this.material = new MeshBasicNodeMaterial({
      map: this.target.texture,
      transparent: true,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      blendSrcAlpha: OneFactor,
      blendDstAlpha: OneMinusSrcAlphaFactor,
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new QuadMesh(this.material);
  }

  render(renderer: WebGPURenderer, scene: Scene, camera: Camera) {
    const clearAlpha = renderer.getClearAlpha();
    const { toneMapping, outputColorSpace } = renderer;

    renderer.getDrawingBufferSize(this.size);
    renderer.getClearColor(this.clearColor);
    this.target.setSize(this.size.x, this.size.y);

    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.setClearColor(this.clearColor, clearAlpha);

    renderer.toneMapping = NoToneMapping;
    renderer.outputColorSpace = LinearSRGBColorSpace;

    this.quad.render(renderer);

    renderer.toneMapping = toneMapping;
    renderer.outputColorSpace = outputColorSpace;
  }

  dispose() {
    this.target.dispose();
    this.material.dispose();
  }
}
