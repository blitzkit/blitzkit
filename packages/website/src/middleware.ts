import { defineMiddleware } from "astro:middleware";
import { clearAwaitCache } from "./hooks/useAwait";

// The dev server keeps modules alive across requests, so islands would keep
// rendering strings cached before an edit until it restarts
export const onRequest = defineMiddleware((_, next) => {
  if (import.meta.env.DEV) clearAwaitCache();

  return next();
});
