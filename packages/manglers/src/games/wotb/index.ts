import { GameMangler } from "../../abstractions/gameMangler";
import { MixedProvider } from "../../abstractions/mixedProvider";
import { wotbIos } from "../../clients/wotbIos";
import { wotbSteam } from "../../clients/wotbSteam";
// import { SkillMangler } from "./skillMangler";

export class WoTBMangler extends GameMangler {
  protected client = new MixedProvider([wotbSteam, wotbIos]);
  // protected manglers = [new SkillMangler()];
  protected manglers = [];
}
