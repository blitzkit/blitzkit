import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useRef } from "react";
import { Mesh, type Camera, type Object3D, type Scene } from "three";
import type { WebGPURenderer } from "../../core/three/nodes";
import { useGraphicsFeature } from "../../hooks/useGraphicsFeature";
import { GraphicsFeature } from "../../stores/graphicsFeatures";

// three's Renderer keeps these private
interface RendererPreCompile {
  _precompilationState: object | null;
  _finishPreCompile: () => void;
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
 * compileAsync parks its state on the renderer while it builds, so two at once
 * clear each other's, and a node that fails to build leaves it parked, which
 * every later frame would render with
 */
function compileScene(gl: WebGPURenderer, scene: Scene, camera: Camera) {
  const renderer = gl as unknown as RendererPreCompile;

  return gl.compileAsync(scene, camera).finally(() => {
    if (renderer._precompilationState !== null) renderer._finishPreCompile();
  });
}

function CanvasPrecompileActive() {
  const seen = useRef(new WeakSet<Object3D>());
  const queued = useRef<Mesh[]>([]);
  const compiling = useRef(false);
  const gl = useThree((state) => state.gl) as unknown as WebGPURenderer;
  const invalidate = useThree((state) => state.invalidate);

  const compile = useCallback(
    (scene: Scene, camera: Camera) => {
      const meshes = queued.current;

      queued.current = [];
      compiling.current = true;

      // compileAsync gathers the visible meshes before it first waits
      for (const mesh of meshes) mesh.visible = true;

      const compiled = compileScene(gl, scene, camera);

      for (const mesh of meshes) mesh.visible = false;

      // a failed compile still shows its meshes, and its error stays unhandled
      compiled.finally(() => {
        for (const mesh of meshes) mesh.visible = true;

        compiling.current = false;

        if (queued.current.length > 0) compile(scene, camera);

        invalidate();
      });
    },
    [gl, invalidate],
  );

  // before everything else, so no other frame callback draws them first
  useFrame(({ scene, camera }) => {
    const fresh: Mesh[] = [];

    scene.traverseVisible((object) => {
      if (!(object instanceof Mesh) || seen.current.has(object)) return;

      seen.current.add(object);
      fresh.push(object);
    });

    for (const mesh of fresh) mesh.visible = false;

    queued.current.push(...fresh);

    if (queued.current.length === 0 || compiling.current) return;

    compile(scene, camera);
  }, -Infinity);

  return null;
}
