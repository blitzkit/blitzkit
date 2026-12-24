import {
  Extension,
  ExtensionProperty,
  PropertyType,
  RefList,
  TextureInfo,
  type IProperty,
  type Nullable,
  type Texture,
  type WriterContext,
} from "@gltf-transform/core";
import { MATERIAL_EFFECTS_EXTENSION } from "../../config/materialEffects";
import { mapEffectMaps } from "./maps";
import type { MaterialEffectsDef } from "./types";

interface IMaterialEffects extends IProperty {
  // effects point into textures by index
  effects: MaterialEffectsDef<number>;
  textures: RefList<Texture>;
  texturesInfo: TextureInfo;
}

export class MaterialEffects extends ExtensionProperty<IMaterialEffects> {
  static EXTENSION_NAME = MATERIAL_EFFECTS_EXTENSION;
  declare extensionName: typeof MATERIAL_EFFECTS_EXTENSION;
  declare propertyType: "MaterialEffects";
  declare parentTypes: [PropertyType.MATERIAL];

  protected init() {
    this.extensionName = MATERIAL_EFFECTS_EXTENSION;
    this.propertyType = "MaterialEffects";
    this.parentTypes = [PropertyType.MATERIAL];
  }

  protected getDefaults() {
    return Object.assign(super.getDefaults(), {
      effects: {},
      textures: new RefList<Texture>(),
      texturesInfo: new TextureInfo(this.graph, "texturesInfo"),
    }) satisfies Nullable<IMaterialEffects>;
  }

  getEffects() {
    return this.get("effects");
  }

  setEffects(effects: MaterialEffectsDef<number>) {
    return this.set("effects", effects);
  }

  listTextures() {
    return this.listRefs("textures");
  }

  addTexture(texture: Texture) {
    return this.addRef("textures", texture);
  }

  getTexturesInfo() {
    return this.getRef("texturesInfo")!;
  }
}

export class MaterialEffectsExtension extends Extension {
  static EXTENSION_NAME = MATERIAL_EFFECTS_EXTENSION;
  extensionName = MATERIAL_EFFECTS_EXTENSION;

  createMaterialEffects() {
    return new MaterialEffects(this.document.getGraph());
  }

  // models are only ever written with gltf-transform
  read() {
    return this;
  }

  write(context: WriterContext) {
    const { json } = context.jsonDoc;

    for (const material of this.document.getRoot().listMaterials()) {
      const materialEffects = material.getExtension<MaterialEffects>(
        MATERIAL_EFFECTS_EXTENSION,
      );

      if (materialEffects === null) continue;

      const materialDef =
        json.materials![context.materialIndexMap.get(material)!];
      const texturesInfo = materialEffects.getTexturesInfo();
      const textureInfos = materialEffects
        .listTextures()
        .map((texture) => context.createTextureInfoDef(texture, texturesInfo));

      materialDef.extensions ??= {};
      materialDef.extensions[MATERIAL_EFFECTS_EXTENSION] = mapEffectMaps(
        materialEffects.getEffects(),
        (texture) => textureInfos[texture],
      );
    }

    return this;
  }
}
