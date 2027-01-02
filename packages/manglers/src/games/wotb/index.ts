import { GameMangler } from "../../abstractions/gameMangler";
import { MixedProvider } from "../../abstractions/mixedProvider";
import { SmartDLCProvider } from "../../abstractions/smartDLCProvider";
import { WebStringsProvider } from "../../abstractions/webStringsProvider";
import { wotbIos } from "../../clients/wotbIos";
import { wotbSteam } from "../../clients/wotbSteam";
import { GameServers } from "../../core/gameServers";
import { AttachmentModelsMangler } from "./attachmentModels";
import { CamouflageTexturesMangler } from "./camouflageTextures";
import { CamouflagesMangler } from "./camouflages";
import { ConsumablesMangler } from "./consumables";
import { EquipmentMangler } from "./equipment";
import { GameDefinitionsMangler } from "./game";
import { MapsMangler } from "./maps";
import { ModelsMangler } from "./models";
import { ProvisionsMangler } from "./provisions";
import { ScriptsMangler } from "./scripts";
import { SkillsMangler } from "./skills";
import { TankAttachmentsMangler } from "./tankAttachments";
import { TankCollisionModelsMangler } from "./tankCollisionModels";
import { TankIconsMangler } from "./tankIcons";
import { TankModelsMangler } from "./tankModels";
import { TankSkinsMangler } from "./tankSkins";
import { TankOpenGraphsMangler } from "./tankOpenGraphs";
import { TanksMangler } from "./tanks";
import { TechTreeMangler } from "./techTree";

const servers = new GameServers(wotbSteam);

export class WoTBMangler extends GameMangler {
  protected game = "wotb";
  protected minimumVersion = "11.22.0";
  protected client = new WebStringsProvider(
    new SmartDLCProvider(new MixedProvider([wotbSteam, wotbIos]), servers),
    servers,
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
    new TankCollisionModelsMangler(),
    new TankModelsMangler(),
    new AttachmentModelsMangler(),
    new TankAttachmentsMangler(),
    new TankSkinsMangler(),
    new CamouflageTexturesMangler(),
    new TankOpenGraphsMangler(),
  ];
}
