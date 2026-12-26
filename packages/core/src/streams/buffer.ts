export class ReadStream {
  public index = 0;
  private dataView: DataView;
  private textDecoderAscii = new TextDecoder("ascii");
  private textDecoderUtf8 = new TextDecoder("utf8");

  constructor(public buffer: ArrayBuffer) {
    this.dataView = new DataView(buffer);
  }

  seek(size: number) {
    this.index += size;
  }
  read(size: number) {
    return this.buffer.slice(this.index, this.index + size);
  }
  consume(size: number) {
    const subarray = this.read(size);
    this.seek(size);

    return subarray;
  }
  consumeArray(size: number) {
    return new Uint8Array(this.consume(size));
  }
  increment(size: number) {
    return (this.index += size) - size;
  }

  getRemainingLength() {
    return this.buffer.byteLength - this.index;
  }

  readRemaining() {
    return this.read(this.getRemainingLength());
  }

  consumeRemaining() {
    return this.consume(this.getRemainingLength());
  }

  byte(size: number) {
    return this.consume(size);
  }

  ascii(size: number) {
    return this.textDecoderAscii.decode(this.consume(size));
  }
  utf8(size: number) {
    return this.textDecoderUtf8.decode(this.consume(size));
  }

  int8() {
    return this.dataView.getInt8(this.increment(1));
  }
  uint8() {
    return this.dataView.getUint8(this.increment(1));
  }
  int16() {
    return this.dataView.getInt16(this.increment(2), true);
  }
  int16BE() {
    return this.dataView.getInt16(this.increment(2));
  }
  int32() {
    return this.dataView.getInt32(this.increment(4), true);
  }
  int32BE() {
    return this.dataView.getInt32(this.increment(4));
  }
  int64() {
    return this.dataView.getBigInt64(this.increment(8), true);
  }
  int64BE() {
    return this.dataView.getBigInt64(this.increment(8));
  }
  uint16() {
    return this.dataView.getUint16(this.increment(2), true);
  }
  uint16BE() {
    return this.dataView.getUint16(this.increment(2));
  }
  uint32() {
    return this.dataView.getUint32(this.increment(4), true);
  }
  uint32BE() {
    return this.dataView.getUint32(this.increment(4));
  }
  uint64() {
    return this.dataView.getBigUint64(this.increment(8), true);
  }
  uint64BE() {
    return this.dataView.getBigUint64(this.increment(8));
  }
  float32() {
    return this.dataView.getFloat32(this.increment(4), true);
  }
  float32BE() {
    return this.dataView.getFloat32(this.increment(4));
  }
  float64() {
    return this.dataView.getFloat64(this.increment(8), true);
  }
  float64BE() {
    return this.dataView.getFloat64(this.increment(8));
  }

  boolean() {
    return this.dataView.getUint8(this.increment(1)) === 1;
  }
}

export class WriteStream {
  private data = new Uint8Array(1);
  private view = new DataView(this.data.buffer);
  private size = 0;
  private textEncoder = new TextEncoder();

  array() {
    return this.data.subarray(0, this.size);
  }

  length() {
    return this.size;
  }

  private reserve(size: number) {
    const required = this.size + size;

    if (required <= this.data.length) return this.size;

    let capacity = this.data.length * 2;

    while (capacity < required) capacity *= 2;

    const data = new Uint8Array(capacity);

    data.set(this.data.subarray(0, this.size));

    this.data = data;
    this.view = new DataView(data.buffer);

    return this.size;
  }

  private increment(size: number) {
    const offset = this.reserve(size);

    this.size += size;

    return offset;
  }

  byte(value: Uint8Array) {
    const offset = this.increment(value.length);

    this.data.set(value, offset);

    return this;
  }

  ascii(value: string) {
    const offset = this.increment(value.length);

    for (let index = 0; index < value.length; index++) {
      this.data[offset + index] = value.charCodeAt(index);
    }

    return this;
  }
  utf8(value: string) {
    // worst case: 3 bytes per UTF-16 code unit
    const offset = this.reserve(value.length * 3);
    const { written } = this.textEncoder.encodeInto(
      value,
      this.data.subarray(offset),
    );

    this.size += written;

    return this;
  }

  int8(value: number) {
    const offset = this.increment(1);

    this.view.setInt8(offset, value);

    return this;
  }
  uint8(value: number) {
    const offset = this.increment(1);

    this.view.setUint8(offset, value);

    return this;
  }
  int16(value: number) {
    const offset = this.increment(2);

    this.view.setInt16(offset, value, true);

    return this;
  }
  int16BE(value: number) {
    const offset = this.increment(2);

    this.view.setInt16(offset, value);

    return this;
  }
  int32(value: number) {
    const offset = this.increment(4);

    this.view.setInt32(offset, value, true);

    return this;
  }
  int32BE(value: number) {
    const offset = this.increment(4);

    this.view.setInt32(offset, value);

    return this;
  }
  int64(value: bigint) {
    const offset = this.increment(8);

    this.view.setBigInt64(offset, value, true);

    return this;
  }
  int64BE(value: bigint) {
    const offset = this.increment(8);

    this.view.setBigInt64(offset, value);

    return this;
  }
  uint16(value: number) {
    const offset = this.increment(2);

    this.view.setUint16(offset, value, true);

    return this;
  }
  uint16BE(value: number) {
    const offset = this.increment(2);

    this.view.setUint16(offset, value);

    return this;
  }
  uint32(value: number) {
    const offset = this.increment(4);

    this.view.setUint32(offset, value, true);

    return this;
  }
  uint32BE(value: number) {
    const offset = this.increment(4);

    this.view.setUint32(offset, value);

    return this;
  }
  uint64(value: bigint) {
    const offset = this.increment(8);

    this.view.setBigUint64(offset, value, true);

    return this;
  }
  uint64BE(value: bigint) {
    const offset = this.increment(8);

    this.view.setBigUint64(offset, value);

    return this;
  }
  float32(value: number) {
    const offset = this.increment(4);

    this.view.setFloat32(offset, value, true);

    return this;
  }
  float32BE(value: number) {
    const offset = this.increment(4);

    this.view.setFloat32(offset, value);

    return this;
  }
  float64(value: number) {
    const offset = this.increment(8);

    this.view.setFloat64(offset, value, true);

    return this;
  }
  float64BE(value: number) {
    const offset = this.increment(8);

    this.view.setFloat64(offset, value);

    return this;
  }
}
