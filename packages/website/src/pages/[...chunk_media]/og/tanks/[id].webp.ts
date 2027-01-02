import { romanize } from "@blitzkit/core";
import {
  readTankIcon,
  TankIconDensity,
  TankIconSize,
} from "@blitzkit/core/src/images/tankIcons";
import { unwrapper } from "@blitzkit/i18n";
import locales from "@blitzkit/i18n/locales.json";
import type { APIContext } from "astro";
import { api } from "../../../../api/dynamic";
import { mixStaticPaths } from "../../../../astro/mixStaticPaths";
import { OGTank } from "../../../../components/OGTank";
import {
  OPEN_GRAPH_TANK_ICON_WIDTH,
  OPEN_GRAPH_WIDTH,
} from "../../../../config/openGraph";
import { TOOLS } from "../../../../config/tools";
import { vfs } from "../../../../core/blitzkit/vfs";
import {
  openGraphImage,
  openGraphResponse,
} from "../../../../core/blitzkit/renderOpenGraph";
import { getStaticPaths as _getStaticPaths } from "../../_index";

interface OGTankProps {
  id: number;
}

const tanks = await api.tanks();
const strings = await api.strings(locales.default);
const unwrap = unwrapper(locales.default);

async function loadWallpaper(nation: string) {
  const wallpaper = await openGraphImage(
    `public/media/national-wallpapers/${nation}.jpg`,
    OPEN_GRAPH_WIDTH,
  );

  return [nation, wallpaper] as const;
}

const tankNations = new Set(
  Object.values(tanks.tanks).map((tank) => tank.nation),
);
const wallpaperLoads = [...tankNations].map(loadWallpaper);
const wallpaperEntries = await Promise.all(wallpaperLoads);
const wallpapers = new Map(wallpaperEntries);

export const getStaticPaths = mixStaticPaths(_getStaticPaths, async () => {
  return Object.values(tanks.tanks).map((tank) => ({
    params: { id: `${tank.id}` },
    props: { id: tank.id } satisfies OGTankProps,
  }));
});

export async function GET({ props }: APIContext<OGTankProps>) {
  const tank = tanks.tanks[props.id];

  const bigIcon = await readTankIcon(
    vfs,
    `${tank.nation}:${tank.dev_name}`,
    TankIconSize.Big,
    TankIconDensity.Double,
  );
  const icon = await openGraphImage(bigIcon, OPEN_GRAPH_TANK_ICON_WIDTH);

  const { nations } = strings.common;
  const nation = nations[tank.nation as keyof typeof nations];
  const tier = `${romanize(tank.tier)}`;
  const tankClass = strings.common.tank_class_medium[tank.class];
  const section = strings.tools[TOOLS.tanks.id as keyof typeof strings.tools];

  const card = OGTank({
    name: strings.common.name,
    section,
    wallpaper: wallpapers.get(tank.nation)!,
    icon,
    tankName: unwrap(tank.name),
    tankType: tank.type,
    path: [nation, tier, tankClass],
  });

  return openGraphResponse(card);
}
