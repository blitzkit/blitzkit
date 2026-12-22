import { ReadStream, WriteStream } from "@blitzkit/vfs/src/streams";

const LONG_LENGTH = 0xff;
const IPV4_BYTES = 4;
const textEncoder = new TextEncoder();

export interface PacketAddress {
  host: string;
  port: number;
  salt: number;
}

export class PacketReadStream extends ReadStream {
  constructor(data: Uint8Array) {
    super(
      data.buffer.slice(
        data.byteOffset,
        data.byteOffset + data.byteLength,
      ) as ArrayBuffer,
    );
  }

  private packedLength() {
    const length = this.uint8();

    if (length !== LONG_LENGTH) return length;

    return this.uint16() | (this.uint8() << 16);
  }

  blob() {
    return this.consumeArray(this.packedLength());
  }

  string() {
    return this.utf8(this.packedLength());
  }

  address() {
    const host = [...this.consumeArray(IPV4_BYTES)].join(".");
    const port = this.uint16BE();
    const salt = this.uint16();

    return { host, port, salt } satisfies PacketAddress;
  }
}

export class PacketWriteStream extends WriteStream {
  blob(bytes: Uint8Array) {
    if (bytes.length < LONG_LENGTH) {
      this.uint8(bytes.length);
    } else {
      this.uint8(LONG_LENGTH)
        .uint16(bytes.length & 0xffff)
        .uint8(bytes.length >>> 16);
    }

    return this.byte(bytes);
  }

  string(value: string) {
    return this.blob(textEncoder.encode(value));
  }

  message(id: number, data: Uint8Array) {
    return this.uint8(id).uint16(data.length).byte(data);
  }
}
