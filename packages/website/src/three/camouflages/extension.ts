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
import { MATERIALS_CAMOUFLAGE_EXTENSION } from "../../config/camouflages";
import type { MaterialsCamouflageDef } from "./types";

interface ICamouflage extends IProperty {
  maskTexture: Texture;
  maskTextureInfo: TextureInfo;
  scaleFactor: number;
  pbr: boolean;
}

export class Camouflage extends ExtensionProperty<ICamouflage> {
  static EXTENSION_NAME = MATERIALS_CAMOUFLAGE_EXTENSION;
  declare extensionName: typeof MATERIALS_CAMOUFLAGE_EXTENSION;
  declare propertyType: "Camouflage";
  declare parentTypes: [PropertyType.MATERIAL];

  protected init() {
    this.extensionName = MATERIALS_CAMOUFLAGE_EXTENSION;
    this.propertyType = "Camouflage";
    this.parentTypes = [PropertyType.MATERIAL];
  }

  protected getDefaults() {
    return Object.assign(super.getDefaults(), {
      maskTexture: null,
      maskTextureInfo: new TextureInfo(this.graph, "maskTextureInfo"),
      scaleFactor: 1,
      pbr: false,
    }) satisfies Nullable<ICamouflage>;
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

// only written; the site never reads its own models back
export class MaterialsCamouflageExtension extends Extension {
  static EXTENSION_NAME = MATERIALS_CAMOUFLAGE_EXTENSION;
  extensionName = MATERIALS_CAMOUFLAGE_EXTENSION;
  prewriteTypes = [PropertyType.MESH];

  createCamouflage() {
    return new Camouflage(this.document.getGraph());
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
      const camouflage = material.getExtension<Camouflage>(
        MATERIALS_CAMOUFLAGE_EXTENSION,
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
      materialDef.extensions[MATERIALS_CAMOUFLAGE_EXTENSION] = {
        maskTexture,
        scaleFactor: camouflage.getScaleFactor(),
        pbr: camouflage.getPbr(),
      } satisfies MaterialsCamouflageDef;
    }

    return this;
  }
}
