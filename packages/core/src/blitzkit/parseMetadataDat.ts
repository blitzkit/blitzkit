import { inflateSync } from "node:zlib";
import { unpickle } from "../python/unpickle";

// First byte of the game's cache files: a zlib header or the pickle PROTO
// opcode
enum DatFormat {
  Zlib = 0x78,
  Pickle = 0x80,
}

export function parseMetadataDat(dat: Uint8Array) {
  switch (dat[0]) {
    case DatFormat.Zlib:
      return unpickle(inflateSync(dat));

    case DatFormat.Pickle:
      return unpickle(dat);

    default:
      throw new Error(
        `Neither zlib nor a pickle (starts with 0x${dat[0].toString(16)})`,
      );
  }
}
