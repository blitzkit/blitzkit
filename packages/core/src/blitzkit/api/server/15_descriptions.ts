import locales from "@blitzkit/i18n/locales.json";
import {
  DescriptionDefinitions,
  DescriptionSource,
  type I18nString,
  type TankDefinition,
} from "@blitzkit/protos";
import { existsSync } from "fs";
import { mkdir, readFile, writeFile } from "fs/promises";
import {
  fetchEncyclopedia,
  EncyclopediaGame,
  type EncyclopediaVehicle,
} from "../../../blitz/fetchEncyclopedia";
import {
  DESCRIPTION_DEV_NAME_SUFFIXES,
  DESCRIPTION_EUROPEAN_NATIONS,
  DESCRIPTION_MATCHES,
  DESCRIPTION_MAX_TIER_DIFFERENCE,
  DESCRIPTION_MIN_NAME_SIMILARITY,
} from "../../../config/descriptionMatches";
import { WG_API_LANGUAGES } from "../../../config/wargamingApi";
import { Cache } from "../cache";
import { ServerBlitzKitAPI14 } from "./14_baseStuff";

interface DescriptionMatch {
  source: DescriptionSource;
  vehicle: EncyclopediaVehicle;
}

export abstract class ServerBlitzKitAPI15 extends ServerBlitzKitAPI14 {
  private normalizeName(name: string) {
    return name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, "");
  }

  private stripTagPrefix(tag: string) {
    return tag.toLowerCase().replace(/^[a-z]{1,3}\d+_/, "");
  }

  private stripTagSeparators(tag: string) {
    return tag.replace(/[-_]/g, "");
  }

  private stripDevNameSuffix(devName: string) {
    const suffix = DESCRIPTION_DEV_NAME_SUFFIXES.find((suffix) =>
      devName.endsWith(suffix),
    );

    if (suffix === undefined) return devName;

    return devName.slice(0, -suffix.length);
  }

  private nameSimilarity(a: string, b: string) {
    const normalizedA = this.normalizeName(a);
    const normalizedB = this.normalizeName(b);

    if (
      normalizedA.includes(normalizedB) ||
      normalizedB.includes(normalizedA)
    ) {
      return 1;
    }

    let shared = 0;

    while (
      shared < Math.min(normalizedA.length, normalizedB.length) &&
      normalizedA[shared] === normalizedB[shared]
    ) {
      shared++;
    }

    return shared / Math.max(normalizedA.length, normalizedB.length);
  }

  private matchDescription(
    tank: TankDefinition,
    blitzVehicles: Map<number, EncyclopediaVehicle>,
    wotVehicles: EncyclopediaVehicle[],
  ) {
    const tankNames = [tank.name, tank.name_full]
      .map((name) => name?.locales[locales.default])
      .filter((name) => name !== undefined);
    const blitzVehicle = blitzVehicles.get(tank.id);

    if (blitzVehicle?.description) {
      return {
        source: DescriptionSource.DESCRIPTION_SOURCE_BLITZ,
        vehicle: blitzVehicle,
      } satisfies DescriptionMatch;
    }

    const tag = DESCRIPTION_MATCHES.get(tank.dev_name);
    const candidates = wotVehicles.filter(
      (vehicle) =>
        vehicle.description &&
        (vehicle.nation === tank.nation ||
          (tank.nation === "european" &&
            DESCRIPTION_EUROPEAN_NATIONS.includes(vehicle.nation))) &&
        Math.abs(vehicle.tier - tank.tier) <= DESCRIPTION_MAX_TIER_DIFFERENCE,
    );
    // dev names like M4_Sherman have no national prefix but look like one
    const strippedDevNames = [
      tank.dev_name.toLowerCase(),
      this.stripTagPrefix(tank.dev_name),
    ]
      .map((devName) => this.stripTagSeparators(devName))
      .flatMap((devName) => [devName, this.stripDevNameSuffix(devName)]);
    let vehicle: EncyclopediaVehicle | undefined;

    if (tag !== undefined) {
      vehicle = wotVehicles.find((vehicle) => vehicle.tag === tag);

      if (vehicle === undefined) {
        throw new Error(
          `Description match for ${tank.dev_name} points to unknown tag ${tag}`,
        );
      }
    }

    vehicle ??=
      candidates.find(
        (vehicle) =>
          vehicle.tank_id === tank.id &&
          tankNames.some(
            (tankName) =>
              this.nameSimilarity(vehicle.name, tankName) >=
              DESCRIPTION_MIN_NAME_SIMILARITY,
          ),
      ) ??
      candidates.find(
        (vehicle) => vehicle.tag?.toLowerCase() === tank.dev_name.toLowerCase(),
      ) ??
      candidates.find((vehicle) => {
        if (vehicle.tag === undefined) return false;

        const strippedTag = this.stripTagSeparators(
          this.stripTagPrefix(vehicle.tag),
        );

        return strippedDevNames.includes(strippedTag);
      }) ??
      candidates.find((vehicle) =>
        tankNames.some(
          (tankName) =>
            this.normalizeName(vehicle.name) === this.normalizeName(tankName),
        ),
      );

    if (vehicle === undefined) return null;

    return {
      source: DescriptionSource.DESCRIPTION_SOURCE_WOT,
      vehicle,
    } satisfies DescriptionMatch;
  }

  private async fetchCachedEncyclopedia(
    game: EncyclopediaGame,
    locale: string,
    language: string,
  ) {
    if (!import.meta.env.DEV) return fetchEncyclopedia(game, language);

    const root = "../../temp/encyclopedia";
    const cachePath = `${root}/${game}-${locale}.json`;

    if (existsSync(cachePath)) {
      const content = await readFile(cachePath, "utf-8");
      return JSON.parse(content) as EncyclopediaVehicle[];
    }

    const vehicles = await fetchEncyclopedia(game, language);

    await mkdir(root, { recursive: true });
    await writeFile(cachePath, JSON.stringify(vehicles));

    return vehicles;
  }

  private async fetchDescriptions(game: EncyclopediaGame) {
    const descriptions: Record<string, Map<number, EncyclopediaVehicle>> = {};

    await Promise.all(
      locales.supported.map(async (supported) => {
        const language = supported.variant_wg_api ?? supported.locale;

        if (!WG_API_LANGUAGES.has(language)) return;

        const vehicles = await this.fetchCachedEncyclopedia(
          game,
          supported.locale,
          language,
        );

        descriptions[supported.locale] = new Map(
          vehicles.map((vehicle) => [vehicle.tank_id, vehicle]),
        );
      }),
    );

    return descriptions;
  }

  @Cache()
  async descriptions() {
    const descriptionDefinitions = DescriptionDefinitions.create();
    // pull requests get no secrets, so no Wargaming application id; Astro
    // inlines "true"/"false" env values as booleans, hence the String()
    if (String(import.meta.env.HAS_ROOT_REPO_CONTEXT) === "false") {
      console.warn("Skipping tank descriptions: no root repo context");
      return descriptionDefinitions;
    }

    const tankDefinitions = await this.tanks();

    console.log("Fetching tank descriptions...");

    const blitz = await this.fetchDescriptions(EncyclopediaGame.Blitz);
    const wot = await this.fetchDescriptions(EncyclopediaGame.WorldOfTanks);
    const wotVehicles = [...wot[locales.default].values()];
    const unmatched: string[] = [];

    for (const tank of Object.values(tankDefinitions.tanks)) {
      const match = this.matchDescription(
        tank,
        blitz[locales.default],
        wotVehicles,
      );

      if (match === null) {
        unmatched.push(tank.dev_name);
        continue;
      }

      const localized =
        match.source === DescriptionSource.DESCRIPTION_SOURCE_BLITZ
          ? blitz
          : wot;
      const text: I18nString = {
        locales: { [locales.default]: match.vehicle.description! },
      };

      for (const locale in localized) {
        const description = localized[locale].get(
          match.vehicle.tank_id,
        )?.description;

        if (!description || description === match.vehicle.description) {
          continue;
        }

        text.locales[locale] = description;
      }

      descriptionDefinitions.descriptions[tank.id] = {
        text,
        source: match.source,
      };
    }

    if (unmatched.length > 0) {
      console.warn(
        `No description for ${unmatched.length} tanks: ${unmatched.join(", ")}`,
      );
    }

    return descriptionDefinitions;
  }
}
