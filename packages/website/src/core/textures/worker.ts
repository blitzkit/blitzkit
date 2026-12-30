import BASIS from "@babylonjs/ktx2encoder/wasm/basis_encoder.js";
import type { TextureEncodingRequest } from "../../types/textureEncoding";

declare const self: Worker;

const OUTPUT_PADDING = 2 ** 16;

async function loadBasis() {
  const wasmPath = Bun.fileURLToPath(
    import.meta.resolve("@babylonjs/ktx2encoder/wasm/basis_encoder.wasm"),
  );
  const wasmBinary = await Bun.file(wasmPath).arrayBuffer();
  const basis = await BASIS({
    wasmBinary,
    // It logs every slice
    print() {},
  });

  basis.initializeBasis();

  return basis;
}

const loading = loadBasis();

// Not after a top-level await, which would lose the first message
self.onmessage = async ({ data }: MessageEvent<TextureEncodingRequest>) => {
  const basis = await loading;
  const encoder = new basis.BasisEncoder();
  const { cBASISTexType2D, cBASISTexType2DArray } = basis.basis_texture_type;
  const type = data.layers.length > 1 ? cBASISTexType2DArray : cBASISTexType2D;

  encoder.setCreateKTX2File(true);
  encoder.setTexType(type.value);
  encoder.setFormatMode(basis.basis_tex_format.cUASTC_LDR_4x4.value);
  encoder.setPackUASTCFlags(data.level);
  encoder.setKTX2UASTCSupercompression(true);
  encoder.setPerceptual(data.srgb);
  encoder.setMipSRGB(data.srgb);
  encoder.setKTX2AndBasisSRGBTransferFunc(data.srgb);
  encoder.setMipGen(true);
  encoder.setMipWrapping(data.repeat);

  data.layers.forEach((layer, index) => {
    if (
      !encoder.setSliceSourceImage(index, layer, data.width, data.height, 0)
    ) {
      throw new Error(`Rejected a ${data.width}x${data.height} texture`);
    }
  });

  // Every mipmap together is at most twice the first one
  const output = new Uint8Array(
    2 * data.width * data.height * data.layers.length + OUTPUT_PADDING,
  );
  const length = encoder.encode(output);

  encoder.delete();

  if (length === 0) {
    throw new Error(`Failed to encode a ${data.width}x${data.height} texture`);
  }

  self.postMessage(output.slice(0, length));
};
