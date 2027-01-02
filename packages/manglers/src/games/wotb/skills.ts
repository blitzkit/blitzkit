import { createSkillDefinitions, type TankmenAvatar } from "@blitzkit/core";
import { SkillDefinitions } from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AssetMangler } from "../../abstractions/assetMangler";
import { TANKMEN_AVATAR_PATH } from "../../config/wotbFiles";
import { GameStrings } from "../../core/gameStrings";

export class SkillsMangler extends AssetMangler<null> {
  name = "skills";
  version = 1;

  protected async paths() {
    return [{ path: "definitions/skills.pb", props: null }];
  }

  protected async inputs() {
    return new Set([TANKMEN_AVATAR_PATH, ...GameStrings.paths()]);
  }

  protected async output(_: null, vfs: AbstractVFS) {
    const strings = await GameStrings.read(vfs);
    const avatar = await vfs.xml<{ root: TankmenAvatar }>(TANKMEN_AVATAR_PATH);
    const definitions = createSkillDefinitions(avatar.root, (name) =>
      strings.get(name),
    );

    return SkillDefinitions.encode(definitions).finish();
  }
}
