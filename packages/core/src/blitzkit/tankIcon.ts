import { alias } from "@blitzkit/core";

export function tankIcon(id: number, size: "big" | "small" = "big") {
  return alias("api", `tanks/${id}/icons/${size}.webp`);
}
