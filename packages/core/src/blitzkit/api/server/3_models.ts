import { createModelDefinitions } from "@blitzkit/core";
import { Cache } from "../cache";
import { ServerBlitzKitAPI2 } from "./2_camouflages";

export abstract class ServerBlitzKitAPI3 extends ServerBlitzKitAPI2 {
  @Cache()
  async models() {
    const definitions = await createModelDefinitions(
      this.vfs,
      this.nationsDir!,
    );

    return definitions;
  }
}
