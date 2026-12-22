import { ReadStream } from "@blitzkit/common";

export class WindowsReadStream extends ReadStream {
  dword() {
    return this.uint32();
  }
}
