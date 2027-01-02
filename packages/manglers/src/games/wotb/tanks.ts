import {
  AUGMENT_ATTRIBUTES_PATH,
  type CamouflagesXml,
  type CombatRolesYaml,
  CommonItemKind,
  commonItemsListPath,
  type ConsumablesCommon,
  createTankDefinitions,
  listCommonItemPaths,
  moduleLayoutPath,
  type ProvisionsCommon,
  readCommonItems,
  type SquadBattleTypeStylesYaml,
} from "@blitzkit/core";
import { TankDefinitions } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import {
  CAMOUFLAGES_XML_PATH,
  COMBAT_ROLES_PATH,
  GAME_TYPES_PATH,
  SQUAD_BATTLE_TYPES_PATH,
  TIER_EQUALIZER_PATH,
} from "../../config/wotbFiles";
import { GameStrings } from "../../core/gameStrings";
import { readNations } from "../../core/nations";
import { listVehicles, vehicleInputs } from "../../core/vehicleInputs";

export class TanksMangler extends AssetMangler<null> {
  name = "tanks";
  version = 1;

  protected async paths() {
    return [{ path: "definitions/tanks.pb", props: null }];
  }

  protected async inputs(_: null, vfs: AbstractVFS) {
    const vehicles = await vehicleInputs(vfs);
    const consumables = await listCommonItemPaths(
      vfs,
      CommonItemKind.Consumables,
    );
    const provisions = await listCommonItemPaths(
      vfs,
      CommonItemKind.Provisions,
    );
    const inputs = new Set([
      CAMOUFLAGES_XML_PATH,
      COMBAT_ROLES_PATH,
      SQUAD_BATTLE_TYPES_PATH,
      GAME_TYPES_PATH,
      TIER_EQUALIZER_PATH,
      commonItemsListPath(CommonItemKind.Consumables),
      ...consumables,
      commonItemsListPath(CommonItemKind.Provisions),
      ...provisions,
      ...vehicles,
      ...GameStrings.paths(),
    ]);
    const optional = await this.optionalPaths(vfs);

    for (const path of optional) {
      const resolved = await vfs.resolve(path);
      if (resolved !== null) inputs.add(path);
    }

    return inputs;
  }

  protected override async existenceInputs(_: null, vfs: AbstractVFS) {
    const optional = await this.optionalPaths(vfs);
    return new Set(optional);
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const strings = await GameStrings.read(vfs);
    const nations = await readNations(vfs);
    const camouflages = await vfs.xml<{ root: CamouflagesXml }>(
      CAMOUFLAGES_XML_PATH,
    );
    const combatRoles = await vfs.yaml<CombatRolesYaml>(COMBAT_ROLES_PATH);
    const squadBattleTypes = await vfs.yaml<SquadBattleTypeStylesYaml>(
      SQUAD_BATTLE_TYPES_PATH,
    );
    const gameTypes =
      await vfs.yaml<SquadBattleTypeStylesYaml>(GAME_TYPES_PATH);
    const tierEqualizer = await vfs.csv(TIER_EQUALIZER_PATH, {
      delimiter: ";",
    });
    const consumables = await readCommonItems<ConsumablesCommon>(
      vfs,
      CommonItemKind.Consumables,
    );
    const provisions = await readCommonItems<ProvisionsCommon>(
      vfs,
      CommonItemKind.Provisions,
    );

    const definitions = await createTankDefinitions(
      vfs,
      {
        nations,
        camouflages: camouflages.root,
        combatRoles,
        squadBattleTypes,
        gameTypes,
        tierEqualizer,
        consumables,
        provisions,
      },
      (name) => strings.get(name),
    );

    return TankDefinitions.encode(definitions).finish();
  }

  // Older builds have no augments, and few tanks have a layout of their own
  private async optionalPaths(vfs: AbstractVFS) {
    const vehicles = await listVehicles(vfs);

    return [
      AUGMENT_ATTRIBUTES_PATH,
      ...vehicles.map(({ nation, tankKey }) =>
        moduleLayoutPath(nation, tankKey),
      ),
    ];
  }
}
