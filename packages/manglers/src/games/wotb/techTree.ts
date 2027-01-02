import {
  type NationTreeYaml,
  toUniqueId,
  type VehicleDefinitionList,
} from "@blitzkit/core";
import { TechTreeDefinitions, type TechTreeTank } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import { NATIONS_PATH } from "../../config/wotbFiles";
import { readNations, tankListPath } from "../../core/nations";

export class TechTreeMangler extends AssetMangler<null> {
  protected name = "tech-tree";
  protected version = 1;

  protected async paths() {
    return [{ path: "tech-tree.pb", props: null }];
  }

  protected async inputs(_: null, vfs: AbstractVFS) {
    const nations = await readNations(vfs);

    return new Set([
      NATIONS_PATH,
      ...nations.map((nation) => this.treePath(nation)),
      ...nations.map((nation) => tankListPath(nation)),
    ]);
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const nations = await readNations(vfs);
    const techTreeDefinitions = TechTreeDefinitions.create();

    for (const nation of nations) {
      const nationTree = await vfs.yaml<NationTreeYaml>(this.treePath(nation));
      const tankList = await vfs.xml<{ root: VehicleDefinitionList }>(
        tankListPath(nation),
      );
      const tanks: TechTreeTank[] = [];

      for (const tankKey in nationTree.tanks) {
        // The client skips tanks it doesn't know
        if (!(tankKey in tankList.root)) continue;

        const [x, y] = nationTree.tanks[tankKey].position;

        tanks.push({
          id: toUniqueId(nation, tankList.root[tankKey].id),
          position: { x, y },
        });
      }

      techTreeDefinitions.trees[nation] = {
        premium_rows: nationTree.premium_rows,
        tanks,
      };
    }

    return TechTreeDefinitions.encode(techTreeDefinitions).finish();
  }

  private treePath(nation: string) {
    return `Data/Configs/TechTree/${nation}_tree.yaml`;
  }
}
