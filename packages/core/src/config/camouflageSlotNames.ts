import { CamouflageKind } from "@blitzkit/protos";

// TODO: port the custom set slot's name
export const CAMOUFLAGE_SLOT_NAMES = new Map([
  [CamouflageKind.CAMOUFLAGE_KIND_WINTER, "Winter"],
  [CamouflageKind.CAMOUFLAGE_KIND_SUMMER, "Summer"],
  [CamouflageKind.CAMOUFLAGE_KIND_DESERT, "Desert"],
  [CamouflageKind.CAMOUFLAGE_KIND_UNIVERSAL, "Universal"],
  [CamouflageKind.CAMOUFLAGE_KIND_VOICEOVER, "Voiceover"],
]);
