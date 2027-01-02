import { uniq } from "lodash-es";
import { Object3D, type Texture } from "three";
import type { GLTFLoaderPlugin, GLTFParser } from "three-stdlib";
import { BLITZKIT_PARTICLE_EFFECT_EXTENSION } from "@blitzkit/core";
import {
  listParticleSprites,
  mapParticleSprites,
} from "@blitzkit/core/src/models/particles/sprites";
import type { BlitzkitParticleEffectDef } from "@blitzkit/core/src/models/particles/types";

export interface BlitzkitParticleEffectSource {
  node: Object3D;
  effect: BlitzkitParticleEffectDef<Texture>;
}

interface TextureInfoDef {
  index: number;
}

/** reads `BLITZKIT_particle_effect` and loads the sprites its layers draw */
export class BlitzkitParticleEffectLoaderPlugin implements GLTFLoaderPlugin {
  readonly name = BLITZKIT_PARTICLE_EFFECT_EXTENSION;
  readonly parser: GLTFParser;
  readonly sources: BlitzkitParticleEffectSource[] = [];

  constructor(parser: GLTFParser) {
    this.parser = parser;
  }

  async afterRoot() {
    const { json, associations } = this.parser;

    for (const [node, reference] of associations) {
      if (!(node instanceof Object3D) || reference.nodes === undefined) {
        continue;
      }

      const { extensions } = json.nodes[reference.nodes];

      if (
        extensions === undefined ||
        !(BLITZKIT_PARTICLE_EFFECT_EXTENSION in extensions)
      ) {
        continue;
      }

      const def = extensions[
        BLITZKIT_PARTICLE_EFFECT_EXTENSION
      ] as BlitzkitParticleEffectDef<TextureInfoDef>;
      const indices = uniq(listParticleSprites(def).map(({ index }) => index));
      const textures: Texture[] = await Promise.all(
        indices.map((index) => this.parser.getDependency("texture", index)),
      );
      const effect = mapParticleSprites(
        def,
        ({ index }) => textures[indices.indexOf(index)],
      );

      this.sources.push({ node, effect });
    }
  }
}
