import { CrewType } from "@blitzkit/protos";
import { BlitzCrewType } from "../types/vehicleDefinitions";

export const BLITZ_CREW_TYPE_TO_BLITZKIT: Record<BlitzCrewType, CrewType> = {
  [BlitzCrewType.Commander]: CrewType.CREW_TYPE_COMMANDER,
  [BlitzCrewType.Driver]: CrewType.CREW_TYPE_DRIVER,
  [BlitzCrewType.Gunner]: CrewType.CREW_TYPE_GUNNER,
  [BlitzCrewType.Loader]: CrewType.CREW_TYPE_LOADER,
  [BlitzCrewType.Radioman]: CrewType.CREW_TYPE_RADIOMAN,
};
