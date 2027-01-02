import { createSkillDefinitions } from "@blitzkit/core";
import { Cache } from "../cache";
import { ServerBlitzKitAPI7 } from "./7_provisions";

export abstract class ServerBlitzKitAPI8 extends ServerBlitzKitAPI7 {
  @Cache()
  async skills() {
    const definitions = createSkillDefinitions(
      this.tankmenAvatar!.root,
      (name) => this.getString(name),
    );

    return definitions;
  }
}
