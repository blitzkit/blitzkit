import { alias } from "@blitzkit/core";
import { api } from "../../api/dynamic";
import { TOOLS, type Tool } from "../../config/tools";

export interface SeoProps {
  // null for the site's own name alone, as on the home page
  title: string | null;
  description: string;
  image: string;
}

export async function toolSeo(tool: Tool, locale: string) {
  const strings = await api.strings(locale);

  const title =
    tool === TOOLS.home
      ? null
      : strings.tools[tool.id as keyof typeof strings.tools];
  const description =
    strings.seo.tools[tool.id as keyof typeof strings.seo.tools];
  const image = alias("media", `og/tools/${tool.id}.webp`);

  return { title, description, image } satisfies SeoProps;
}
