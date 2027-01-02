import {
  type CommonItemKind,
  commonItemsListPath,
  type ItemDefinitionContext,
  listCommonItemPaths,
  readCommonItems,
  tankListPath,
} from "@blitzkit/core";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import { NATIONS_PATH } from "../../config/wotbFiles";
import { GameStrings } from "../../core/gameStrings";
import { readNations, readTankIds } from "../../core/nations";

// Consumables and provisions, which the game defines the same way
export abstract class CommonItemsMangler<
  Items extends object,
> extends AssetMangler<null> {
  protected abstract kind: CommonItemKind;

  protected abstract encode(
    items: Items,
    context: ItemDefinitionContext,
  ): Uint8Array;

  protected async paths() {
    return [{ path: `definitions/${this.kind}.pb`, props: null }];
  }

  protected async inputs(_: null, vfs: AbstractVFS) {
    const nations = await readNations(vfs);
    const items = await listCommonItemPaths(vfs, this.kind);

    return new Set([
      NATIONS_PATH,
      commonItemsListPath(this.kind),
      ...items,
      ...nations.map((nation) => tankListPath(nation)),
      ...GameStrings.paths(),
    ]);
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const items = await readCommonItems<Items>(vfs, this.kind);
    const tankIds = await readTankIds(vfs);
    const strings = await GameStrings.read(vfs);

    return this.encode(items, {
      tankIds,
      getString: (name) => strings.get(name),
    });
  }
}
