import locales from "@blitzkit/i18n/locales.json";
import type { APIContext } from "astro";
import { api } from "../../../../api/dynamic";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import { OGTool } from "../../../../components/OGTool";
import { OPEN_GRAPH_WIDTH } from "../../../../config/openGraph";
import { CURRENT_SEASON } from "../../../../config/seasons";
import { TOOLS, type Tool } from "../../../../config/tools";
import {
  openGraphImage,
  openGraphResponse,
} from "../../../../core/blitzkit/renderOpenGraph";
import { seasonHeroPath } from "../../../../core/blitzkit/seasonHeroPath";
import { toolBannerPath } from "../../../../core/blitzkit/toolBannerPath";
import { getStaticPaths as _getStaticPaths } from "../../_index";

interface OGToolProps {
  tool: Tool;
}

export const getStaticPaths = mixStaticPaths(_getStaticPaths, () =>
  Object.values(TOOLS).map((tool) => ({
    params: { tool: tool.id },
    props: { tool } satisfies OGToolProps,
  })),
);

export async function GET({ props }: APIContext<OGToolProps>) {
  const strings = await api.strings(locales.default);
  const isHome = props.tool === TOOLS.home;

  const bannerPath = isHome
    ? await seasonHeroPath(CURRENT_SEASON)
    : await toolBannerPath(props.tool.id);
  const banner = await openGraphImage(bannerPath, OPEN_GRAPH_WIDTH);

  const title = isHome
    ? null
    : strings.tools[props.tool.id as keyof typeof strings.tools];

  const card = OGTool({
    banner,
    title,

    name: strings.common.name,
    description:
      strings.seo.tools[props.tool.id as keyof typeof strings.seo.tools],
  });

  return openGraphResponse(card);
}
