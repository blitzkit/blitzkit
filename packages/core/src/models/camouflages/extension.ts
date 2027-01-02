import {
  Extension,
  ExtensionProperty,
  PropertyType,
  TextureChannel,
  TextureInfo,
  type IProperty,
  type Nullable,
  type ReaderContext,
  type Texture,
  type WriterContext,
} from "@gltf-transform/core";
import { BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION } from "../../config/gltfExtensions";
import type { BlitzkitMaterialsCamouflageDef } from "./types";

interface IBlitzkitCamouflage extends IProperty {
  maskTexture: Texture;
  maskTextureInfo: TextureInfo;
  scaleFactor: number;
  pbr: boolean;
}

export class BlitzkitCamouflage extends ExtensionProperty<IBlitzkitCamouflage> {
  static EXTENSION_NAME = BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION;
  declare extensionName: typeof BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION;
  declare propertyType: "BlitzkitCamouflage";
  declare parentTypes: [PropertyType.MATERIAL];

  protected init() {
    this.extensionName = BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION;
    this.propertyType = "BlitzkitCamouflage";
    this.parentTypes = [PropertyType.MATERIAL];
  }

  protected getDefaults() {
    return Object.assign(super.getDefaults(), {
      maskTexture: null,
      maskTextureInfo: new TextureInfo(this.graph, "maskTextureInfo"),
      scaleFactor: 1,
      pbr: false,
    }) satisfies Nullable<IBlitzkitCamouflage>;
  }

  getMaskTexture() {
    return this.getRef("maskTexture");
  }

  getMaskTextureInfo() {
    return this.getRef("maskTextureInfo")!;
  }

  setMaskTexture(texture: Texture | null) {
    return this.setRef("maskTexture", texture, {
      channels: TextureChannel.R,
    });
  }

  getScaleFactor() {
    return this.get("scaleFactor");
  }

  setScaleFactor(scaleFactor: number) {
    return this.set("scaleFactor", scaleFactor);
  }

  getPbr() {
    return this.get("pbr");
  }

  setPbr(pbr: boolean) {
    return this.set("pbr", pbr);
  }
}

// only written; the site reads it with BlitzkitMaterialsCamouflageLoaderPlugin
export class BlitzkitMaterialsCamouflageExtension extends Extension {
  static EXTENSION_NAME = BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION;
  extensionName = BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION;
  prewriteTypes = [PropertyType.MESH];

  createBlitzkitCamouflage() {
    return new BlitzkitCamouflage(this.document.getGraph());
  }

  read(_context: ReaderContext) {
    return this;
  }

  write(_context: WriterContext) {
    return this;
  }

  prewrite(context: WriterContext) {
    const { jsonDoc } = context;

    for (const material of this.document.getRoot().listMaterials()) {
      const camouflage = material.getExtension<BlitzkitCamouflage>(
        BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION,
      );

      if (camouflage === null) continue;

      const texture = camouflage.getMaskTexture();

      if (texture === null) continue;

      const materialIndex = context.materialIndexMap.get(material)!;
      const materialDef = jsonDoc.json.materials![materialIndex];
      const maskTexture = context.createTextureInfoDef(
        texture,
        camouflage.getMaskTextureInfo(),
      );

      materialDef.extensions ??= {};
      materialDef.extensions[BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION] = {
        maskTexture,
        scaleFactor: camouflage.getScaleFactor(),
        pbr: camouflage.getPbr(),
      } satisfies BlitzkitMaterialsCamouflageDef;
    }

    return this;
  }
}
