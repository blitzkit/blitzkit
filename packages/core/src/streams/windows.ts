import { ReadStream } from "@blitzkit/vfs";

export class WindowsReadStream extends ReadStream {
  dword() {
    return this.uint32();
  }
}
