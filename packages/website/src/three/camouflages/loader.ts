import { Material, type Texture } from "three";
import type { GLTF, GLTFLoaderPlugin, GLTFParser } from "three-stdlib";
import { BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION } from "@blitzkit/core";
import type { BlitzkitMaterialsCamouflageDef } from "@blitzkit/core/src/models/camouflages/types";

export interface BlitzkitMaterialsCamouflageSource {
  mask: Texture;
  scaleFactor: number;
  pbr: boolean;
}

/** reads `BLITZKIT_materials_camouflage` and loads the masks */
export class BlitzkitMaterialsCamouflageLoaderPlugin implements GLTFLoaderPlugin {
  readonly name = BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION;
  readonly parser: GLTFParser;
  // only materials the game can paint have one
  readonly sources = new Map<Material, BlitzkitMaterialsCamouflageSource>();

  constructor(parser: GLTFParser) {
    this.parser = parser;
  }

  async afterRoot() {
    const { json, associations } = this.parser;

    for (const [material, reference] of associations) {
      if (
        !(material instanceof Material) ||
        reference?.materials === undefined
      ) {
        continue;
      }

      const { extensions } = json.materials[reference.materials];

      if (
        extensions === undefined ||
        !(BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION in extensions)
      ) {
        continue;
      }

      const def = extensions[
        BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION
      ] as BlitzkitMaterialsCamouflageDef;
      const mask: Texture = await this.parser.getDependency(
        "texture",
        def.maskTexture.index,
      );

      this.sources.set(material, {
        mask,
        scaleFactor: def.scaleFactor,
        pbr: def.pbr,
      });
    }
  }
}

export function camouflageSources(gltf: GLTF) {
  const plugin = gltf.parser.plugins[
    BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION
  ] as BlitzkitMaterialsCamouflageLoaderPlugin;

  return plugin.sources;
}
