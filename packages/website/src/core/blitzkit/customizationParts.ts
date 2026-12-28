import { readCustomizationParts } from "@blitzkit/core";
import { vfs } from "./vfs";

export const customizationParts = await readCustomizationParts(vfs);
