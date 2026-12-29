import type { WebGLRenderer } from "three";
import type { GLTFLoader, KTX2Loader as StdlibKTX2Loader } from "three-stdlib";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";

// Shared, as every one of them starts workers of its own
export const ktx2Loader = new KTX2Loader();

export function loadKtx2Textures(loader: GLTFLoader, renderer: WebGLRenderer) {
  ktx2Loader.detectSupport(renderer);
  // Only their types differ, but three-stdlib's own is too old for the encoder
  loader.setKTX2Loader(ktx2Loader as unknown as StdlibKTX2Loader);
}
