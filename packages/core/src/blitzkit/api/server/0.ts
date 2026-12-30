import {
  BlitzCrewType,
  type BlitzModuleType,
  type BlitzStrings,
  type BlitzTankClass,
  type BlitzTankFilterDefinitionCategory,
  type CamouflagesXml,
  type CamouflagesYaml,
  type CombatRolesYaml,
  type ConsumablesCommon,
  DISPLAY_PARAMS_WITHOUT_PERCENT,
  type DisplayParams,
  type DisplayParamsClasses,
  fillDescription,
  type MapsYaml,
  type OptionalDevices,
  type OptionalDeviceSlots,
  parseGameVersionFile,
  type ProvisionsCommon,
  type SquadBattleTypeStylesYaml,
  type TankmenAvatar,
  toUniqueId,
  type VehicleDefinitionList,
  type VersionTxt,
} from "@blitzkit/core";
import { defaultLocaleString } from "@blitzkit/i18n";
import locales from "@blitzkit/i18n/locales.json";
import {
  ConsumableTankCategoryFilterCategory,
  CrewType,
  I18nString,
  type ItemDescription,
  ModuleType,
  TankClass,
} from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { isEqual, round } from "lodash-es";
import type { parse } from "node:path";
import { parse as parseYaml } from "yaml";
import type { BlitzEffectScript } from "../../../types";
import { AbstractBlitzKitAPI } from "../abstract";

interface DescribedItem {
  description?: string;
  script?: BlitzEffectScript;
  display_params?: DisplayParams;
}

interface DescriptionParams {
  values: Map<string, number | DisplayParamsClasses>;
  isDisplay: boolean;
}

export abstract class ServerBlitzKitAPI0 extends AbstractBlitzKitAPI {
  // TODO: move most of these to their respective constructors

  protected vfs: AbstractVFS;
  protected parsePath?: typeof parse;

  protected nationSlugDiscriminators = {
    china: "cn",
    european: "eu",
    france: "fr",
    germany: "de",
    japan: "jp",
    other: "ot",
    uk: "gb",
    usa: "us",
    ussr: "ru",
  };
  protected blitzModuleTypeToBlitzkit: Record<
    keyof BlitzModuleType,
    ModuleType
  > = {
    chassis: ModuleType.MODULE_TYPE_TRACKS,
    engine: ModuleType.MODULE_TYPE_ENGINE,
    gun: ModuleType.MODULE_TYPE_GUN,
    turret: ModuleType.MODULE_TYPE_TURRET,
    vehicle: ModuleType.MODULE_TYPE_VEHICLE,
  };
  protected blitzkitCrewTypeToBlitz: Record<CrewType, BlitzCrewType> = {
    [CrewType.CREW_TYPE_COMMANDER]: BlitzCrewType.Commander,
    [CrewType.CREW_TYPE_DRIVER]: BlitzCrewType.Driver,
    [CrewType.CREW_TYPE_GUNNER]: BlitzCrewType.Gunner,
    [CrewType.CREW_TYPE_LOADER]: BlitzCrewType.Loader,
    [CrewType.CREW_TYPE_RADIOMAN]: BlitzCrewType.Radioman,
  };
  protected blitzCrewTypeToBlitzkit: Record<BlitzCrewType, CrewType> = {
    [BlitzCrewType.Commander]: CrewType.CREW_TYPE_COMMANDER,
    [BlitzCrewType.Driver]: CrewType.CREW_TYPE_DRIVER,
    [BlitzCrewType.Gunner]: CrewType.CREW_TYPE_GUNNER,
    [BlitzCrewType.Loader]: CrewType.CREW_TYPE_LOADER,
    [BlitzCrewType.Radioman]: CrewType.CREW_TYPE_RADIOMAN,
  };
  protected blitzTankClassToBlitzkit: Record<BlitzTankClass, TankClass> = {
    lightTank: TankClass.TANK_CLASS_LIGHT,
    "AT-SPG": TankClass.TANK_CLASS_TANK_DESTROYER,
    heavyTank: TankClass.TANK_CLASS_HEAVY,
    mediumTank: TankClass.TANK_CLASS_MEDIUM,
  };
  protected blitzTankFilterDefinitionCategoryToBlitzkit: Record<
    BlitzTankFilterDefinitionCategory,
    ConsumableTankCategoryFilterCategory
  > = {
    clip: ConsumableTankCategoryFilterCategory.CONSUMABLE_TANK_CATEGORY_FILTER_CATEGORY_CLIP,
  };

  protected botPattern = /^.+((tutorial_bot(\d+)?)|(TU))$/;

  private stringsI18n: Record<string, Record<string, string>> = {};
  protected nationsDir?: string[];
  protected tankStringIdMap: Record<string, number> = {};
  protected consumablesCommon: ConsumablesCommon = {};
  protected provisionsCommon: ProvisionsCommon = {};

  // TODO: suffix with "yaml"s and "xml"s
  protected optionalDevices?: { root: OptionalDevices };
  protected optionalDeviceSlots?: { root: OptionalDeviceSlots };
  protected tankmenAvatar?: { root: TankmenAvatar };
  protected mapsYaml?: MapsYaml;
  protected camouflagesXml?: { root: CamouflagesXml };
  protected camouflagesYaml?: CamouflagesYaml;
  protected squadBattleTypeStyles?: SquadBattleTypeStylesYaml;
  protected gameTypeSelectorStyles?: SquadBattleTypeStylesYaml;
  protected combatRoles?: CombatRolesYaml;
  protected tierEqualizer?: string[][];
  protected version?: VersionTxt;

  constructor(vfs: AbstractVFS) {
    super();

    this.vfs = vfs;
  }

  async init() {
    const { existsSync } = await import("fs");
    const { readFile, writeFile, mkdir } = await import("fs/promises");

    const path = await import("node:path");

    this.parsePath = path.parse;

    console.log("Fetching game data...");
    this.nationsDir = await this.vfs
      .dir("Data/XML/item_defs/vehicles")
      .then((files) => files.filter((nation) => nation !== "common"));

    this.optionalDevices = await this.vfs.xml<{ root: OptionalDevices }>(
      "Data/XML/item_defs/vehicles/common/optional_devices.xml",
    );
    this.optionalDeviceSlots = await this.vfs.xml<{
      root: OptionalDeviceSlots;
    }>("Data/XML/item_defs/vehicles/common/optional_device_slots.xml");
    this.tankmenAvatar = await this.vfs.xml<{ root: TankmenAvatar }>(
      "Data/XML/item_defs/tankmen/avatar.xml",
    );
    this.mapsYaml = await this.vfs.yaml<MapsYaml>("Data/maps.yaml");
    this.camouflagesXml = await this.vfs.xml<{ root: CamouflagesXml }>(
      "Data/XML/item_defs/vehicles/common/camouflages.xml",
    );
    this.camouflagesYaml = await this.vfs.yaml<CamouflagesYaml>(
      "Data/camouflages.yaml",
    );
    this.squadBattleTypeStyles = await this.vfs.yaml<SquadBattleTypeStylesYaml>(
      `Data/UI/Screens3/Lobby/Hangar/Squad/SquadBattleType.yaml`,
    );
    this.gameTypeSelectorStyles =
      await this.vfs.yaml<SquadBattleTypeStylesYaml>(
        `Data/UI/Screens/Lobby/Hangar/GameTypeSelector.yaml`,
      );
    this.combatRoles = await this.vfs.yaml<CombatRolesYaml>(
      `Data/XML/item_defs/vehicles/common/combat_roles.yaml`,
    );
    this.tierEqualizer = await this.vfs.csv(
      // spell:disable-next-line
      `Data/XML/item_defs/vehicles/common/tier_equializer.csv`,
      { delimiter: ";" },
    );

    const versionTxt = await this.vfs.text("Data/version.txt");
    const version = parseGameVersionFile(versionTxt);

    this.version = version;

    console.log("Fetching game localizations...");

    await Promise.all(
      locales.supported.map(async (supported) => {
        const root = `../../temp/game-strings/${version.build}`;
        const cachePath = `${root}/${supported.locale}.json`;

        if (existsSync(cachePath)) {
          console.log(`  Cache hit for ${supported.locale}`);

          const content = await readFile(cachePath, "utf-8");
          this.stringsI18n[supported.locale] = JSON.parse(
            content,
          ) as BlitzStrings;

          return;
        }

        console.log(
          `  Cache miss for ${supported.locale} (this will take a while...)`,
        );

        const stringsLocale =
          supported.variant_blitz_strings ?? supported.locale;
        const networkStrings = (await fetch(
          `https://stufficons.wgcdn.co/localizations/${stringsLocale}.yaml`,
        )
          .then((response) => response.text())
          .then(parseYaml)) as BlitzStrings;
        const localStrings = await this.vfs.yaml<BlitzStrings>(
          `Data/Strings/${stringsLocale}.yaml`,
        );
        const combined = { ...networkStrings, ...localStrings };

        await mkdir(root, { recursive: true });
        await writeFile(cachePath, JSON.stringify(combined));

        this.stringsI18n[supported.locale] = combined;
      }),
    );

    console.log("Fetching consumable and provision data...");

    for (const match of (
      await this.vfs.text(
        `Data/XML/item_defs/vehicles/common/consumables/list.xml`,
      )
    ).matchAll(/<items path="(.+)\.xml"\/>/g)) {
      if (match[1] === "prototypes") continue;

      Object.assign(
        this.consumablesCommon,
        (
          await this.vfs.xml<{ root: ConsumablesCommon }>(
            `Data/XML/item_defs/vehicles/common/consumables/${match[1]}.xml`,
          )
        ).root,
      );
    }

    for (const match of (
      await this.vfs.text(
        `Data/XML/item_defs/vehicles/common/provisions/list.xml`,
      )
    ).matchAll(/<items path="(.+)\.xml"\/>/g)) {
      if (match[1] === "prototypes") continue;

      Object.assign(
        this.provisionsCommon,
        (
          await this.vfs.xml<{ root: ConsumablesCommon }>(
            `Data/XML/item_defs/vehicles/common/provisions/${match[1]}.xml`,
          )
        ).root,
      );
    }

    for (const nation of this.nationsDir!) {
      const tankList = await this.vfs.xml<{ root: VehicleDefinitionList }>(
        `Data/XML/item_defs/vehicles/${nation}/list.xml`,
      );

      for (const tankKey in tankList.root) {
        if (this.botPattern.test(tankKey)) continue;

        const tank = tankList.root[tankKey];
        const tankId = toUniqueId(nation, tank.id);

        this.tankStringIdMap[`${nation}:${tankKey}`] = tankId;
      }
    }

    return this;
  }

  protected getTankFilterIds(
    name: string,
    definitionKey: string,
    filter: "include" | "exclude",
  ) {
    const keys = name.trim().split(/\s+/).filter(Boolean);

    return keys.flatMap((key) => {
      const id = this.tankStringIdMap[key];

      if (id === undefined) {
        console.warn(
          `Skipping unavailable tank "${key}" in ${filter} vehicle filter for "${definitionKey}"`,
        );
        return [];
      }

      return [id];
    });
  }

  // Like the client, falls back to the bonuses of the script only when there are
  // no display params. Descriptions with bonuses write out their sign and unit
  private parseDisplayParams({ script, display_params }: DescribedItem) {
    const values = new Map<string, number | DisplayParamsClasses>();
    const isDisplay = typeof display_params === "object";
    const source = isDisplay ? display_params : script?.bonusValues;

    if (typeof source !== "object") {
      return { values, isDisplay } satisfies DescriptionParams;
    }

    for (const [name, amount] of Object.entries(source)) {
      if (typeof amount === "number") {
        values.set(name, amount);
        continue;
      }

      if (
        typeof amount !== "object" ||
        amount === null ||
        !("Light" in amount)
      ) {
        continue;
      }

      values.set(name, amount as DisplayParamsClasses);
    }

    return { values, isDisplay } satisfies DescriptionParams;
  }

  private fillItemDescription(
    { locales: templates }: I18nString,
    { values, isDisplay }: DescriptionParams,
    tankClass: keyof DisplayParamsClasses,
  ) {
    const filled = I18nString.create();

    for (const [locale, template] of Object.entries(templates)) {
      const text = fillDescription(template, (name, _, unit) => {
        if (!values.has(name)) return null;

        const amount = values.get(name)!;
        const value = typeof amount === "number" ? amount : amount[tankClass];
        const rounded = round(value, 1);

        // The legacy stereoscope has display params but writes out its own unit
        if (
          !isDisplay ||
          unit !== "" ||
          DISPLAY_PARAMS_WITHOUT_PERCENT.has(name)
        ) {
          return `${rounded}`;
        }

        return `${rounded > 0 ? "+" : ""}${rounded}%`;
      });

      if (text === null) return;

      filled.locales[locale] = text;
    }

    return filled;
  }

  // Undefined if a number is missing from the game files
  protected getItemDescription(item: DescribedItem) {
    const template = this.getString(item.description);

    if (template === undefined) return;

    const params = this.parseDisplayParams(item);
    const light = this.fillItemDescription(template, params, "Light");
    const medium = this.fillItemDescription(template, params, "Medium");
    const heavy = this.fillItemDescription(template, params, "Heavy");
    const tankDestroyer = this.fillItemDescription(template, params, "AT_SPG");

    if (
      light === undefined ||
      medium === undefined ||
      heavy === undefined ||
      tankDestroyer === undefined
    ) {
      return;
    }

    if ([medium, heavy, tankDestroyer].every((text) => isEqual(text, light))) {
      return {
        text: { $case: "common", value: light },
      } satisfies ItemDescription;
    }

    return {
      text: {
        $case: "classes",
        value: {
          values: {
            [TankClass.TANK_CLASS_LIGHT]: light,
            [TankClass.TANK_CLASS_MEDIUM]: medium,
            [TankClass.TANK_CLASS_HEAVY]: heavy,
            [TankClass.TANK_CLASS_TANK_DESTROYER]: tankDestroyer,
          },
        },
      },
    } satisfies ItemDescription;
  }

  protected getString(name: string): I18nString;
  protected getString(name: string | undefined): I18nString | undefined;
  protected getString(name: string | undefined) {
    if (name === undefined) return;

    const defaultString = this.stringsI18n[locales.default][name] ?? name;
    const string = defaultLocaleString(defaultString);

    for (const { locale } of locales.supported) {
      const localizedString = this.stringsI18n[locale][name] ?? defaultString;

      if (localizedString === defaultString) continue;

      string.locales[locale] = localizedString;
    }

    return string;
  }

  // For text the game may deliberately leave blank, through an empty key or a
  // key whose string is empty. Broken keys still show as their path
  protected getOptionalString(name: string | undefined) {
    const string = this.getString(name);

    if (string === undefined || string.locales[locales.default] === "") return;

    return string;
  }
}
