/// <reference path="../.astro/types.d.ts" />

declare module "@babylonjs/ktx2encoder/wasm/basis_encoder.js" {
  // Basis Universal's own bindings, which come without types
  const BASIS: (options: {
    wasmBinary: ArrayBuffer;
    print: () => void;
  }) => Promise<any>;

  export default BASIS;
}
