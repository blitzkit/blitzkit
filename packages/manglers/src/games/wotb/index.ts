import { GameMangler } from "../../abstractions/gameMangler";
import { MixedProvider } from "../../abstractions/mixedProvider";
import { SmartDLCProvider } from "../../abstractions/smartDLCProvider";
import { WebProvider } from "../../abstractions/webProvider";
import { wotbIos } from "../../clients/wotbIos";
import { wotbSteam } from "../../clients/wotbSteam";
import { WOTB_SMART_DLC_URL } from "../../config/wotbClients";
import { WEB_STRINGS_FOLDER, WEB_STRINGS_URL } from "../../config/wotbFiles";
import { CamouflagesMangler } from "./camouflages";
import { ConsumablesMangler } from "./consumables";
import { EquipmentMangler } from "./equipment";
import { GameDefinitionsMangler } from "./game";
import { MapsMangler } from "./maps";
import { ModelsMangler } from "./models";
import { ProvisionsMangler } from "./provisions";
import { ScriptsMangler } from "./scripts";
import { SkillsMangler } from "./skills";
import { TankIconsMangler } from "./tankIcons";
import { TanksMangler } from "./tanks";
import { TechTreeMangler } from "./techTree";

export class WoTBMangler extends GameMangler {
  protected game = "wotb";
  protected client = new WebProvider(
    new SmartDLCProvider(
      new MixedProvider([wotbSteam, wotbIos]),
      WOTB_SMART_DLC_URL,
    ),
    WEB_STRINGS_FOLDER,
    WEB_STRINGS_URL,
  );
  protected manglers = [
    new TechTreeMangler(),
    new CamouflagesMangler(),
    new ConsumablesMangler(),
    new ProvisionsMangler(),
    new EquipmentMangler(),
    new GameDefinitionsMangler(),
    new MapsMangler(),
    new ScriptsMangler(),
    new SkillsMangler(),
    new TanksMangler(),
    new ModelsMangler(),
    new TankIconsMangler(),
  ];
}
