import { uniq } from "lodash-es";
import { Object3D, type Texture } from "three";
import type { GLTFLoaderPlugin, GLTFParser } from "three-stdlib";
import { PARTICLE_EFFECT_EXTENSION } from "../../../config/particles";
import { listParticleSprites, mapParticleSprites } from "./sprites";
import type { ParticleEffectDef } from "./types";

export interface ParticleEffectSource {
  node: Object3D;
  effect: ParticleEffectDef<Texture>;
}

interface TextureInfoDef {
  index: number;
}

/** reads `BLITZKIT_particle_effect` and loads the sprites its layers draw */
export class ParticleEffectLoaderPlugin implements GLTFLoaderPlugin {
  readonly name = PARTICLE_EFFECT_EXTENSION;
  readonly parser: GLTFParser;
  readonly sources: ParticleEffectSource[] = [];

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
        !(PARTICLE_EFFECT_EXTENSION in extensions)
      ) {
        continue;
      }

      const def = extensions[
        PARTICLE_EFFECT_EXTENSION
      ] as ParticleEffectDef<TextureInfoDef>;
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
