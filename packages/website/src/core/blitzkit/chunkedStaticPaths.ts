import { environmentConfig } from "@blitzkit/core";
import { assertSecret } from "@blitzkit/vfs";
import type { GetStaticPaths } from "astro";

export function chunkedStaticPaths(chunk: string) {
  return function () {
    const environment = environmentConfig();
    const chunksEnv = assertSecret(import.meta.env.CHUNK);
    const chunks = chunksEnv.split(",");

    if (chunksEnv !== "*" && !chunks.includes(chunk)) {
      return [];
    }

    return [
      { params: { [`chunk_${chunk}`]: environment.paths[chunk] ?? undefined } },
    ];
  } satisfies GetStaticPaths;
}
