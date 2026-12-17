import {
  Extension,
  ExtensionProperty,
  PropertyType,
  RefList,
  TextureInfo,
  type GLTF,
  type IProperty,
  type Nullable,
  type ReaderContext,
  type Texture,
  type WriterContext,
} from "@gltf-transform/core";
import { uniq } from "lodash-es";
import { PARTICLE_EFFECT_EXTENSION } from "../../../config/particles";
import { listParticleSprites, mapParticleSprites } from "./sprites";
import type { ParticleEffectDef } from "./types";

interface IParticleEffect extends IProperty {
  // layers point into sprites by index
  effect: ParticleEffectDef<number>;
  sprites: RefList<Texture>;
  spritesInfo: TextureInfo;
}

export class ParticleEffect extends ExtensionProperty<IParticleEffect> {
  static EXTENSION_NAME = PARTICLE_EFFECT_EXTENSION;
  declare extensionName: typeof PARTICLE_EFFECT_EXTENSION;
  declare propertyType: "ParticleEffect";
  declare parentTypes: [PropertyType.NODE];

  protected init() {
    this.extensionName = PARTICLE_EFFECT_EXTENSION;
    this.propertyType = "ParticleEffect";
    this.parentTypes = [PropertyType.NODE];
  }

  protected getDefaults() {
    return Object.assign(super.getDefaults(), {
      effect: null,
      sprites: new RefList<Texture>(),
      spritesInfo: new TextureInfo(this.graph, "spritesInfo"),
    }) satisfies Nullable<IParticleEffect>;
  }

  getEffect() {
    return this.get("effect");
  }

  setEffect(effect: ParticleEffectDef<number>) {
    return this.set("effect", effect);
  }

  listSprites() {
    return this.listRefs("sprites");
  }

  addSprite(sprite: Texture) {
    return this.addRef("sprites", sprite);
  }

  getSpritesInfo() {
    return this.getRef("spritesInfo")!;
  }
}

/**
 * keeps a particle effect on the node it plays from, with its sprites as
 * textures of the document
 */
export class ParticleEffectExtension extends Extension {
  static EXTENSION_NAME = PARTICLE_EFFECT_EXTENSION;
  extensionName = PARTICLE_EFFECT_EXTENSION;

  createParticleEffect() {
    return new ParticleEffect(this.document.getGraph());
  }

  read(context: ReaderContext) {
    const { json } = context.jsonDoc;

    for (const [index, nodeDef] of (json.nodes ?? []).entries()) {
      if (
        nodeDef.extensions === undefined ||
        !(PARTICLE_EFFECT_EXTENSION in nodeDef.extensions)
      ) {
        continue;
      }

      const def = nodeDef.extensions[
        PARTICLE_EFFECT_EXTENSION
      ] as ParticleEffectDef<GLTF.ITextureInfo>;
      const textures = uniq(listParticleSprites(def).map(({ index }) => index));
      const particleEffect = this.createParticleEffect().setEffect(
        mapParticleSprites(def, ({ index }) => textures.indexOf(index)),
      );

      for (const texture of textures) {
        particleEffect.addSprite(
          context.textures[json.textures![texture].source!],
        );
      }

      context.nodes[index].setExtension(
        PARTICLE_EFFECT_EXTENSION,
        particleEffect,
      );
    }

    return this;
  }

  write(context: WriterContext) {
    const { json } = context.jsonDoc;

    for (const node of this.document.getRoot().listNodes()) {
      const particleEffect = node.getExtension<ParticleEffect>(
        PARTICLE_EFFECT_EXTENSION,
      );

      if (particleEffect === null) continue;

      const nodeDef = json.nodes![context.nodeIndexMap.get(node)!];
      const spritesInfo = particleEffect.getSpritesInfo();
      const textureInfos = particleEffect
        .listSprites()
        .map((sprite) => context.createTextureInfoDef(sprite, spritesInfo));

      nodeDef.extensions ??= {};
      nodeDef.extensions[PARTICLE_EFFECT_EXTENSION] = mapParticleSprites(
        particleEffect.getEffect(),
        (sprite) => textureInfos[sprite],
      );
    }

    return this;
  }
}
