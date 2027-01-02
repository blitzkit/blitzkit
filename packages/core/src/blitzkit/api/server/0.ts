import {
  type BlitzStrings,
  BOT_TANK_PATTERN,
  type CamouflagesXml,
  type CamouflagesYaml,
  type CombatRolesYaml,
  CommonItemKind,
  type ConsumablesCommon,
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
  readCommonItems,
  resolveGameString,
} from "@blitzkit/core";
import locales from "@blitzkit/i18n/locales.json";
import type { I18nString } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { parse as parseYaml } from "yaml";
import { AbstractBlitzKitAPI } from "../abstract";

export abstract class ServerBlitzKitAPI0 extends AbstractBlitzKitAPI {
  // TODO: move most of these to their respective constructors

  protected vfs: AbstractVFS;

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

    this.consumablesCommon = await readCommonItems<ConsumablesCommon>(
      this.vfs,
      CommonItemKind.Consumables,
    );
    this.provisionsCommon = await readCommonItems<ProvisionsCommon>(
      this.vfs,
      CommonItemKind.Provisions,
    );

    for (const nation of this.nationsDir!) {
      const tankList = await this.vfs.xml<{ root: VehicleDefinitionList }>(
        `Data/XML/item_defs/vehicles/${nation}/list.xml`,
      );

      for (const tankKey in tankList.root) {
        if (BOT_TANK_PATTERN.test(tankKey)) continue;

        const tank = tankList.root[tankKey];
        const tankId = toUniqueId(nation, tank.id);

        this.tankStringIdMap[`${nation}:${tankKey}`] = tankId;
      }
    }

    return this;
  }

  protected getString(name: string): I18nString;
  protected getString(name: string | undefined): I18nString | undefined;
  protected getString(name: string | undefined) {
    if (name === undefined) return;

    return resolveGameString(this.stringsI18n, name);
  }
}
