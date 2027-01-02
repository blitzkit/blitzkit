import type { I18nString } from "@blitzkit/protos";
import { sluggify } from "../blitzkit/sluggify";
import { NATION_SLUG_DISCRIMINATORS } from "../config/vehicles";
import type { VehicleDefinitionList } from "../types/vehicleDefinitionList";
import type { NationVehicles } from "./nationVehicles";
import { toUniqueId } from "./toUniqueId";
import { listTankKeys } from "./vehicleFiles";

interface SlugRequester {
  id: number;
  key: string;
  nation: string;
}

// Ends the keys of the tutorial's copies of tanks
const TUTORIAL_SUFFIX = "TUR";

export function createTankNames(
  tank: VehicleDefinitionList[string],
  getString: (name: string) => I18nString,
) {
  const full = getString(tank.userString);

  if (tank.shortUserString === undefined || tank.shortUserString === "") {
    return { name: full, name_full: undefined };
  }

  return { name: getString(tank.shortUserString), name_full: full };
}

// Every tank's slug by its ID
export function createTankSlugs(
  nations: Iterable<NationVehicles>,
  getString: (name: string) => I18nString,
) {
  const requesters = new Map<string, SlugRequester[]>();
  const slugs = new Map<number, string>();

  for (const { nation, tanks } of nations) {
    for (const key of listTankKeys(tanks)) {
      const id = toUniqueId(nation, tanks[key].id);
      const { name } = createTankNames(tanks[key], getString);
      const slug = sluggify(name.locales.en);

      if (!requesters.has(slug)) requesters.set(slug, []);

      requesters.get(slug)!.push({ id, key, nation });
    }
  }

  for (const [slug, tanks] of requesters) {
    if (tanks.length === 1) {
      slugs.set(tanks[0].id, slug);
      continue;
    }

    const keys = tanks.map(({ key }) => key).join(", ");

    if (tanks.length > 2) {
      throw new Error(`Too many tanks share the slug ${slug}: ${keys}`);
    }

    const tutorials = tanks.filter(({ key }) => key.endsWith(TUTORIAL_SUFFIX));

    switch (tutorials.length) {
      case 0: {
        for (const { id, nation } of tanks) {
          slugs.set(id, `${slug}-${NATION_SLUG_DISCRIMINATORS.get(nation)!}`);
        }

        break;
      }

      case 1: {
        for (const tank of tanks) {
          slugs.set(tank.id, tutorials.includes(tank) ? `${slug}-tur` : slug);
        }

        break;
      }

      default: {
        throw new Error(`Two tutorial tanks share the slug ${slug}: ${keys}`);
      }
    }
  }

  return slugs;
}
