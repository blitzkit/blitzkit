import type { GLProps } from "@react-three/fiber";
import { GraphicsFeatures } from "../../stores/graphicsFeatures";
import { loadNodes } from "./nodeLoader";
import type * as NodesModule from "./nodes";
import { RENDER_BACKEND, RenderBackend } from "./renderBackend";

// R3F doesn't export what it hands a gl factory
type RendererFactory = Extract<GLProps, (props: never) => unknown>;
type RendererFactoryProps = Parameters<RendererFactory>[0];

/**
 * R3F configures a canvas again on each of its renders, and makes a renderer
 * every time until one has resolved, so every call for a canvas shares one
 */
const renderers = new WeakMap<
  RendererFactoryProps["canvas"],
  Promise<NodesModule.WebGPURenderer>
>();

async function initRenderer(canvas: RendererFactoryProps["canvas"]) {
  const { WebGPURenderer } = await loadNodes();
  const renderer = new WebGPURenderer({
    canvas: canvas as HTMLCanvasElement,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });

  const logDeviceLost = renderer.onDeviceLost;

  renderer.onDeviceLost = (info) => {
    logDeviceLost.call(renderer, info);

    if (info.api === "WebGPU") fallBackToWebGL();
  };

  await renderer.init();

  return renderer;
}

// three never makes a new device, so the canvas stays blank until a reload
function fallBackToWebGL() {
  GraphicsFeatures.mutate((draft) => {
    draft.webgpu = false;
  });
  location.reload();
}

export function createWebGPURenderer({ canvas }: RendererFactoryProps) {
  let renderer = renderers.get(canvas);

  if (renderer === undefined) {
    renderer = initRenderer(canvas);
    renderers.set(canvas, renderer);
  }

  return renderer;
}

// a canvas's gl prop: the WebGPU renderer when it's on, else its own WebGL options
export function canvasRenderer(gl?: GLProps) {
  return RENDER_BACKEND === RenderBackend.WebGPU ? createWebGPURenderer : gl;
}
