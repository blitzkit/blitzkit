import { assertSecret } from "@blitzkit/vfs/src/assertSecret";

export function staticAsset(path: string) {
  return `${assertSecret(import.meta.env.PUBLIC_STATIC_ASSET_BASE)}/${path}`;
}
