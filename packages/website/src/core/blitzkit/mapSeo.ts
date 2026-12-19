import { alias } from "@blitzkit/core";
import { unwrapper } from "@blitzkit/i18n";
import type { MapDefinition } from "@blitzkit/protos";
import { api } from "../../api/dynamic";
import type { SeoProps } from "./toolSeo";

export async function mapSeo(map: MapDefinition, locale: string) {
  const strings = await api.strings(locale);

  const unwrap = unwrapper(locale);

  const title = unwrap(map.name!);
  const description = strings.seo.tools.maps;
  const image = alias("api", `maps/${map.id}/icons/big.webp`);

  return { title, description, image } satisfies SeoProps;
}
