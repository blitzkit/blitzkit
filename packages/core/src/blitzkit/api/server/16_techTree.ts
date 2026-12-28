import type { NationTreeYaml } from "@blitzkit/core";
import { TechTreeDefinitions, type TechTreeTank } from "@blitzkit/protos";
import { Cache } from "../cache";
import { ServerBlitzKitAPI15 } from "./15_descriptions";

export abstract class ServerBlitzKitAPI16 extends ServerBlitzKitAPI15 {
  @Cache()
  async techTree() {
    const techTreeDefinitions = TechTreeDefinitions.create();

    for (const nation of this.nationsDir!) {
      const nationTree = await this.vfs.yaml<NationTreeYaml>(
        `Data/Configs/TechTree/${nation}_tree.yaml`,
      );
      const tanks: TechTreeTank[] = [];

      for (const [tankKey, { position }] of Object.entries(nationTree.tanks)) {
        const stringId = `${nation}:${tankKey}`;

        // The client skips tanks it doesn't know
        if (!(stringId in this.tankStringIdMap)) continue;

        tanks.push({
          id: this.tankStringIdMap[stringId],
          position: { x: position[0], y: position[1] },
        });
      }

      techTreeDefinitions.trees[nation] = {
        premium_rows: nationTree.premium_rows,
        tanks,
      };
    }

    return techTreeDefinitions;
  }
}
