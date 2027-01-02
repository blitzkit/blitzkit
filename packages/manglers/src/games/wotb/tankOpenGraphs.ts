import {
  createTankNames,
  listTankKeys,
  OPEN_GRAPH_TANK_ICON_WIDTH,
  OPEN_GRAPH_WIDTH,
  readTankList,
  resolveTankClass,
  resolveTankType,
  romanize,
  toUniqueId,
} from "@blitzkit/core";
import { OGTank } from "@blitzkit/core/src/components/OGTank";
import {
  openGraphImage,
  renderOpenGraph,
} from "@blitzkit/core/src/images/renderOpenGraph";
import {
  listTankIconFiles,
  readTankIcon,
  TankIconDensity,
  TankIconSize,
} from "@blitzkit/core/src/images/tankIcons";
import { unwrapper } from "@blitzkit/i18n";
import locales from "@blitzkit/i18n/locales.json";
import strings from "@blitzkit/i18n/strings/en.json";
import type { TankType } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler, type AssetPath } from "../../abstractions/assetMangler";
import { NATIONAL_WALLPAPERS_FOLDER } from "../../config/nationalWallpapers";
import { GameStrings } from "../../core/gameStrings";
import { readNations } from "../../core/nations";
import { toHex } from "../../core/toHex";

interface TankOpenGraphProps {
  // `nation:tankKey`
  vehicle: string;
  name: string;
  section: string;
  tankName: string;
  tankType: TankType;
  path: string[];
  wallpaper: string;
  // The wallpaper isn't a game file, so this is what puts it in the fingerprint
  wallpaperDigest: string;
}

// The cards that links to tanks show
export class TankOpenGraphsMangler extends AssetMangler<TankOpenGraphProps> {
  name = "tank-open-graphs";
  version = 1;

  private wallpapers = new Map<string, Promise<string>>();

  protected async paths(vfs: AbstractVFS) {
    const nations = await readNations(vfs);
    const gameStrings = await GameStrings.read(vfs);
    const unwrap = unwrapper(locales.default);
    const paths: AssetPath<TankOpenGraphProps>[] = [];

    for (const nation of nations) {
      const tanks = await readTankList(vfs, nation);
      const wallpaper = `${NATIONAL_WALLPAPERS_FOLDER}/${nation}.jpg`;
      const wallpaperBytes = await Bun.file(wallpaper).bytes();
      const wallpaperDigest = toHex(Bun.hash.xxHash64(wallpaperBytes));

      for (const key of listTankKeys(tanks)) {
        const tank = tanks[key];
        const vehicle = `${nation}:${key}`;
        const tags = tank.tags.split(" ");

        const names = createTankNames(tank, (name) => gameStrings.get(name));
        const tankClass = resolveTankClass(vehicle, tags);
        const tankType = resolveTankType(tank, tags);

        paths.push({
          path: `tanks/${toUniqueId(nation, tank.id)}/og.webp`,
          props: {
            vehicle,
            name: strings.common.name,
            section: strings.tools.tanks,
            tankName: unwrap(names.name),
            tankType,
            path: [
              strings.common.nations[
                nation as keyof typeof strings.common.nations
              ],
              `${romanize(tank.level)}`,
              strings.common.tank_class_medium[tankClass],
            ],
            wallpaper,
            wallpaperDigest,
          },
        });
      }
    }

    return paths;
  }

  protected async inputs({ vehicle }: TankOpenGraphProps, vfs: AbstractVFS) {
    const { read } = await this.iconFiles(vehicle, vfs);
    return read;
  }

  protected override async existenceInputs(
    { vehicle }: TankOpenGraphProps,
    vfs: AbstractVFS,
  ) {
    const { checked } = await this.iconFiles(vehicle, vfs);
    return checked;
  }

  protected async output(
    {
      vehicle,
      name,
      section,
      tankName,
      tankType,
      path,
      wallpaper,
    }: TankOpenGraphProps,
    vfs: AbstractVFS,
  ) {
    const tankIcon = await readTankIcon(
      vfs,
      vehicle,
      TankIconSize.Big,
      TankIconDensity.Double,
    );
    const icon = await openGraphImage(tankIcon, OPEN_GRAPH_TANK_ICON_WIDTH);
    const background = await this.wallpaper(wallpaper);
    const card = OGTank({
      name,
      section,
      wallpaper: background,
      icon,
      tankName,
      tankType,
      path,
    });

    return await renderOpenGraph(card);
  }

  private async iconFiles(vehicle: string, vfs: AbstractVFS) {
    return await listTankIconFiles(
      vfs,
      vehicle,
      TankIconSize.Big,
      TankIconDensity.Double,
    );
  }

  // Resized once for all of a nation's tanks
  private wallpaper(path: string) {
    if (!this.wallpapers.has(path)) {
      this.wallpapers.set(path, openGraphImage(path, OPEN_GRAPH_WIDTH));
    }

    return this.wallpapers.get(path)!;
  }
}
