import { alias, romanize } from "@blitzkit/core";
import { literals, unwrapper } from "@blitzkit/i18n";
import type { TankDefinition } from "@blitzkit/protos";
import { api } from "../../api/dynamic";
import { CHARACTERISTIC_RENDER_CONFIGS } from "../../config/characteristicsGroups";
import { computeDefaultCharacteristics } from "../../hooks/useCharacteristics";
import type { RenderedCharacteristicName } from "../../types/characteristics";
import { renderCharacteristic } from "./renderCharacteristic";
import type { SeoProps } from "./toolSeo";

export async function tankSeo(tank: TankDefinition, locale: string) {
  const strings = await api.strings(locale);

  const unwrap = unwrapper(locale);
  const nations = strings.common.nations_adjectives;
  const characteristics = computeDefaultCharacteristics(tank)!;

  // Without units, a number renders to plain text
  function render(name: RenderedCharacteristicName) {
    return renderCharacteristic(
      characteristics.get(name)!,
      CHARACTERISTIC_RENDER_CONFIGS.get(name)!,
      locale,
      strings,
      false,
    ) as string;
  }

  const name = unwrap(tank.name);
  const tier = romanize(tank.tier);
  const nation = nations[tank.nation as keyof typeof nations];
  const tankClass = strings.common.tank_class_long_lowercase[tank.class];
  const variables = {
    name,
    tier,
    nation,
    class: tankClass,
    health: render("health"),
    damage: render("damage"),
    penetration: render("penetration"),
    speed: render("speed_top"),
  };

  const title = literals(strings.seo.tank.title, variables);
  const description = literals(strings.seo.tank.description, variables);
  const image = alias("media", `og/tanks/${tank.id}.webp`);

  return { title, description, image } satisfies SeoProps;
}
