import { times } from "lodash-es";

// a property's values are floats at the end of its buffer
export function readFloatProperties(property: ArrayBuffer, count: number) {
  const view = new DataView(property);
  const start = view.byteLength - 4 * count;

  return times(count, (index) => view.getFloat32(start + 4 * index, true));
}
