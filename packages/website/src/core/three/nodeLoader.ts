import type * as NodesModule from "./nodes";

/**
 * The TSL materials and the WebGPU renderer, loaded only by pages that use
 * the WebGPU renderer so the WebGL build stays as small as it was
 */
let nodes: typeof NodesModule | undefined;

export async function loadNodes() {
  nodes ??= await import("./nodes");

  return nodes;
}

// for code under a canvas, which only mounts once its renderer has loaded these
export function getNodes() {
  if (nodes === undefined) {
    throw new Error("The WebGPU nodes are used before the renderer loaded");
  }

  return nodes;
}
