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
import { BLITZKIT_PARTICLE_EFFECT_EXTENSION } from "../../config/gltfExtensions";
import { listParticleSprites, mapParticleSprites } from "./sprites";
import type { BlitzkitParticleEffectDef } from "./types";

interface IBlitzkitParticleEffect extends IProperty {
  // layers point into sprites by index
  effect: BlitzkitParticleEffectDef<number>;
  sprites: RefList<Texture>;
  spritesInfo: TextureInfo;
}

export class BlitzkitParticleEffect extends ExtensionProperty<IBlitzkitParticleEffect> {
  static EXTENSION_NAME = BLITZKIT_PARTICLE_EFFECT_EXTENSION;
  declare extensionName: typeof BLITZKIT_PARTICLE_EFFECT_EXTENSION;
  declare propertyType: "BlitzkitParticleEffect";
  declare parentTypes: [PropertyType.NODE];

  protected init() {
    this.extensionName = BLITZKIT_PARTICLE_EFFECT_EXTENSION;
    this.propertyType = "BlitzkitParticleEffect";
    this.parentTypes = [PropertyType.NODE];
  }

  protected getDefaults() {
    return Object.assign(super.getDefaults(), {
      effect: null,
      sprites: new RefList<Texture>(),
      spritesInfo: new TextureInfo(this.graph, "spritesInfo"),
    }) satisfies Nullable<IBlitzkitParticleEffect>;
  }

  getEffect() {
    return this.get("effect");
  }

  setEffect(effect: BlitzkitParticleEffectDef<number>) {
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
export class BlitzkitParticleEffectExtension extends Extension {
  static EXTENSION_NAME = BLITZKIT_PARTICLE_EFFECT_EXTENSION;
  extensionName = BLITZKIT_PARTICLE_EFFECT_EXTENSION;

  createBlitzkitParticleEffect() {
    return new BlitzkitParticleEffect(this.document.getGraph());
  }

  read(context: ReaderContext) {
    const { json } = context.jsonDoc;

    for (const [index, nodeDef] of (json.nodes ?? []).entries()) {
      if (
        nodeDef.extensions === undefined ||
        !(BLITZKIT_PARTICLE_EFFECT_EXTENSION in nodeDef.extensions)
      ) {
        continue;
      }

      const def = nodeDef.extensions[
        BLITZKIT_PARTICLE_EFFECT_EXTENSION
      ] as BlitzkitParticleEffectDef<GLTF.ITextureInfo>;
      const textures = uniq(listParticleSprites(def).map(({ index }) => index));
      const particleEffect = this.createBlitzkitParticleEffect().setEffect(
        mapParticleSprites(def, ({ index }) => textures.indexOf(index)),
      );

      for (const texture of textures) {
        particleEffect.addSprite(
          context.textures[json.textures![texture].source!],
        );
      }

      context.nodes[index].setExtension(
        BLITZKIT_PARTICLE_EFFECT_EXTENSION,
        particleEffect,
      );
    }

    return this;
  }

  write(context: WriterContext) {
    const { json } = context.jsonDoc;

    for (const node of this.document.getRoot().listNodes()) {
      const particleEffect = node.getExtension<BlitzkitParticleEffect>(
        BLITZKIT_PARTICLE_EFFECT_EXTENSION,
      );

      if (particleEffect === null) continue;

      const nodeDef = json.nodes![context.nodeIndexMap.get(node)!];
      const spritesInfo = particleEffect.getSpritesInfo();
      const textureInfos = particleEffect
        .listSprites()
        .map((sprite) => context.createTextureInfoDef(sprite, spritesInfo));

      nodeDef.extensions ??= {};
      nodeDef.extensions[BLITZKIT_PARTICLE_EFFECT_EXTENSION] =
        mapParticleSprites(
          particleEffect.getEffect(),
          (sprite) => textureInfos[sprite],
        );
    }

    return this;
  }
}
