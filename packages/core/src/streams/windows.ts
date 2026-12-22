import { ReadStream } from "@blitzkit/vfs/src/streams";

export class WindowsReadStream extends ReadStream {
  dword() {
    return this.uint32();
  }
}
