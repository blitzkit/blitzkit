import { parseSpriteDescriptor } from "../blitz/spriteDescriptor";

const textDecoder = new TextDecoder();

function readFourCC(buffer: Uint8Array, offset: number) {
  return textDecoder.decode(buffer.subarray(offset, offset + 4));
}

// The descriptor in a standalone texture's RIFF `extr` chunk
export function readPackedSpriteDescriptor(buffer: Uint8Array) {
  if (
    buffer.length < 12 ||
    readFourCC(buffer, 0) !== "RIFF" ||
    readFourCC(buffer, 8) !== "WEBP"
  ) {
    return null;
  }

  const view = new DataView(
    buffer.buffer,
    buffer.byteOffset,
    buffer.byteLength,
  );
  let offset = 12;

  while (offset + 8 <= buffer.length) {
    const chunkId = readFourCC(buffer, offset);
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    const dataEnd = dataStart + chunkSize;

    if (dataEnd > buffer.length) return null;

    if (chunkId === "extr") {
      const text = textDecoder.decode(buffer.subarray(dataStart, dataEnd));

      return parseSpriteDescriptor(text);
    }

    offset = dataEnd + (chunkSize % 2);
  }

  return null;
}
