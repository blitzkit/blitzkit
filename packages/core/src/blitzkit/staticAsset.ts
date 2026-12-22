import { assertSecret } from "@blitzkit/common";

export function staticAsset(path: string) {
  return `${assertSecret(import.meta.env.PUBLIC_STATIC_ASSET_BASE)}/${path}`;
}
