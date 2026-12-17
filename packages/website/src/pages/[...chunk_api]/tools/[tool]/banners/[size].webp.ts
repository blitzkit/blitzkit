import type { APIContext, GetStaticPathsItem } from "astro";
import sharp from "sharp";
import { IMAGE_QUALITY } from "../../../../../config/images";
import { mixStaticPaths } from "../../../../../astro/mixStaticPaths";
import {
  TOOL_BANNER_HEIGHTS,
  ToolBannerSize,
  TOOLS,
} from "../../../../../config/tools";
import { toolBannerPath } from "../../../../../core/blitzkit/toolBannerPath";
import { getStaticPaths as _getStaticPaths } from "../../../_index";

interface ToolBannerProps {
  tool: string;
  size: ToolBannerSize;
}

export const getStaticPaths = mixStaticPaths(_getStaticPaths, () =>
  Object.values(TOOLS).flatMap((tool) =>
    Object.values(ToolBannerSize).map(
      (size) =>
        ({
          params: { tool: tool.id, size },
          props: { tool: tool.id, size } satisfies ToolBannerProps,
        }) satisfies GetStaticPathsItem,
    ),
  ),
);

export async function GET({ props }: APIContext<ToolBannerProps>) {
  const height = TOOL_BANNER_HEIGHTS[props.size];
  const bannerPath = await toolBannerPath(props.tool);
  let image = sharp(bannerPath);

  if (height !== null) image = image.resize({ height });

  return new Response(
    new Uint8Array(await image.webp({ quality: IMAGE_QUALITY }).toBuffer()),
  );
}
