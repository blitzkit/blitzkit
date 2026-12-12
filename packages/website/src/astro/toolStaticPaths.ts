import { getCookedResource } from "@blitzkit/core";
import type { GetStaticPathsItem } from "astro";
import type { Tool } from "../config/tools";

// One empty path that mixStaticPaths multiplies through, or none when the tool
// is disabled or a cooked resource it needs is missing, like when cooking
// couldn't log in, so its pages are left out of the build
export function toolStaticPaths(tool: Tool) {
  return async function () {
    if (tool.disabled === true) return [];

    if (tool.requires !== undefined) {
      for (const resource of tool.requires) {
        const cooked = await getCookedResource(resource);

        if (cooked === null) return [];
      }
    }

    return [{ params: {}, props: {} }] satisfies GetStaticPathsItem[];
  };
}
