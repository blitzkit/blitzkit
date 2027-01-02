import { GameMangler } from "../../abstractions/gameMangler";
import { MixedProvider } from "../../abstractions/mixedProvider";
import { SmartDLCProvider } from "../../abstractions/smartDLCProvider";
import { wotbIos } from "../../clients/wotbIos";
import { wotbSteam } from "../../clients/wotbSteam";
import { WOTB_SMART_DLC_URL } from "../../config/wotbClients";
import { CamouflagesMangler } from "./camouflages";
// import { SkillMangler } from "./skillMangler";
import { TechTreeMangler } from "./techTree";

export class WoTBMangler extends GameMangler {
  protected game = "wotb";
  protected client = new SmartDLCProvider(
    new MixedProvider([wotbSteam, wotbIos]),
    WOTB_SMART_DLC_URL,
  );
  // protected manglers = [new SkillMangler()];
  protected manglers = [new TechTreeMangler(), new CamouflagesMangler()];
}
