import {
  camouflageFashions,
  camouflageSwatch,
  type CamouflageSwatch,
} from "@blitzkit/core";
import type { APIContext, GetStaticPathsItem } from "astro";
import { isEqual, uniqWith } from "lodash-es";
import { api } from "../../../../api/dynamic";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import { readCamouflageSwatch } from "../../../../core/blitz/readCamouflageSwatch";
import { getStaticPaths as _getStaticPaths } from "../../_index";

interface CamouflageIconProps {
  swatch: CamouflageSwatch;
}

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  const definitions = await api.camouflages();
  const paths: GetStaticPathsItem[] = [];

  for (const camouflage of Object.values(definitions.camouflages)) {
    // its sprite isn't shipped
    if (camouflage.key === "voiceover_test") continue;

    const candidates = camouflageFashions(camouflage)
      .map((fashion) => camouflageSwatch(camouflage, fashion))
      .filter((swatch) => swatch !== null);
    const swatches = uniqWith(candidates, isEqual);

    if (swatches.length !== 1) {
      throw new Error(
        `Expected 1 swatch for camouflage ${camouflage.id} (${camouflage.key}), got ${swatches.length}`,
      );
    }

    paths.push({
      params: { id: `${camouflage.id}` },
      props: { swatch: swatches[0] },
    });
  }

  return paths;
});

export async function GET({ props }: APIContext<CamouflageIconProps>) {
  const image = await readCamouflageSwatch(props.swatch);

  return new Response(image);
}
