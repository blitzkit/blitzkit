import { createMapDefinitions } from "@blitzkit/core";
import { Cache } from "../cache";
import { ServerBlitzKitAPI3 } from "./3_models";

export abstract class ServerBlitzKitAPI4 extends ServerBlitzKitAPI3 {
  @Cache()
  async maps() {
    const definitions = createMapDefinitions(this.mapsYaml!, (name) =>
      this.getString(name),
    );

    return definitions;
  }
}
