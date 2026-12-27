import { CamouflageKind } from "@blitzkit/protos";

// the appearance panel's tabs between them hold every camouflage that changes
// the tank's look: the universal tab takes every seasonal one, and the custom
// set tab the attachments
export const LOOK_CAMOUFLAGE_SLOTS = [
  CamouflageKind.CAMOUFLAGE_KIND_UNIVERSAL,
  CamouflageKind.CAMOUFLAGE_KIND_CUSTOMIZATION,
];
