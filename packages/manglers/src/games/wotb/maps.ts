import { createMapDefinitions, type MapsYaml } from "@blitzkit/core";
import { MapDefinitions } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import { MAPS_PATH } from "../../config/wotbFiles";
import { GameStrings } from "../../core/gameStrings";

export class MapsMangler extends AssetMangler<null> {
  name = "maps";
  version = 1;

  protected async paths() {
    return [{ path: "definitions/maps.pb", props: null }];
  }

  protected async inputs() {
    return new Set([MAPS_PATH, ...GameStrings.paths()]);
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const strings = await GameStrings.read(vfs);
    const maps = await vfs.yaml<MapsYaml>(MAPS_PATH);
    const definitions = createMapDefinitions(maps, (name) => strings.get(name));

    return MapDefinitions.encode(definitions).finish();
  }
}
