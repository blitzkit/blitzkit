import type { NumberPlateAtlasesYaml } from "@blitzkit/core";
import { vfs } from "./vfs";

export const numberPlateAtlases = await vfs.yaml<NumberPlateAtlasesYaml>(
  "Data/3d/Tanks/NumberPlateAtlases.yaml",
);
