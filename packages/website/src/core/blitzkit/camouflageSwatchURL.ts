import { alias } from "@blitzkit/core";

export function camouflageSwatchURL(id: number) {
  return alias("api", `icons/camouflages/${id}.webp`);
}
