import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import { Mesh, type Camera, type Object3D, type Scene } from "three";
import type { WebGPURenderer } from "../../core/three/nodes";
import { useGraphicsFeature } from "../../hooks/useGraphicsFeature";
import { GraphicsFeature } from "../../stores/graphicsFeatures";

// three's Renderer keeps these private
interface RendererObjectHandling {
  _handleObjectFunction: unknown;
  _currentRenderContext: unknown;
  _currentRenderObjectFunction: unknown;
  _compilationPromises: unknown;
}

/**
 * Builds new meshes' pipelines in the background before they draw, instead of
 * stalling the page on their first frame. A mesh stays hidden until its
 * pipelines are in, because WebGPURenderer draws with whatever pipeline a
 * mesh has, ready or not.
 */
export function CanvasPrecompile() {
  const enabled = useGraphicsFeature(GraphicsFeature.PrecompileShaders);

  return enabled ? <CanvasPrecompileActive /> : null;
}

/**
 * compileAsync swaps the renderer into only building pipelines and swaps it
 * back without a finally, so a node that fails to build would leave every
 * later frame drawing nothing
 */
function compileMesh(
  gl: WebGPURenderer,
  mesh: Mesh,
  camera: Camera,
  scene: Scene,
) {
  const renderer = gl as unknown as RendererObjectHandling;
  const {
    _handleObjectFunction,
    _currentRenderContext,
    _currentRenderObjectFunction,
    _compilationPromises,
  } = renderer;
  const compile = gl.compileAsync(mesh, camera, scene);

  Object.assign(renderer, {
    _handleObjectFunction,
    _currentRenderContext,
    _currentRenderObjectFunction,
    _compilationPromises,
  } satisfies RendererObjectHandling);

  return compile;
}

function CanvasPrecompileActive() {
  const seen = useRef(new WeakSet<Object3D>());
  const gl = useThree((state) => state.gl) as unknown as WebGPURenderer;

  // before everything else, so no other frame callback draws them first
  useFrame(({ scene, camera, invalidate }) => {
    const fresh: Mesh[] = [];

    scene.traverseVisible((object) => {
      if (!(object instanceof Mesh) || seen.current.has(object)) return;

      seen.current.add(object);
      fresh.push(object);
    });

    if (fresh.length === 0) return;

    const compiles = fresh.map((mesh) => compileMesh(gl, mesh, camera, scene));

    for (const mesh of fresh) mesh.visible = false;

    // a failed compile still shows its meshes, and its error stays unhandled
    Promise.all(compiles).finally(() => {
      for (const mesh of fresh) mesh.visible = true;

      invalidate();
    });
  }, -Infinity);

  return null;
}
