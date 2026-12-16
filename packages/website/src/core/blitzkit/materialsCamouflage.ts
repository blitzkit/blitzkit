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
import {
  BLITZKIT_MATERIALS_CAMOUFLAGE,
  type MaterialsCamouflageDef,
} from "./materialsCamouflageDef";

interface ICamouflage extends IProperty {
  maskTexture: Texture;
  maskTextureInfo: TextureInfo;
  scaleFactor: number;
  pbr: boolean;
}

export class Camouflage extends ExtensionProperty<ICamouflage> {
  public static EXTENSION_NAME = BLITZKIT_MATERIALS_CAMOUFLAGE;
  declare public extensionName: typeof BLITZKIT_MATERIALS_CAMOUFLAGE;
  declare public propertyType: "Camouflage";
  declare public parentTypes: [PropertyType.MATERIAL];

  protected init() {
    this.extensionName = BLITZKIT_MATERIALS_CAMOUFLAGE;
    this.propertyType = "Camouflage";
    this.parentTypes = [PropertyType.MATERIAL];
  }

  protected getDefaults() {
    return Object.assign(super.getDefaults() as IProperty, {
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
    return this.getRef("maskTexture") ? this.getRef("maskTextureInfo") : null;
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
export class BlitzkitMaterialsCamouflage extends Extension {
  public static readonly EXTENSION_NAME = BLITZKIT_MATERIALS_CAMOUFLAGE;
  public readonly extensionName = BLITZKIT_MATERIALS_CAMOUFLAGE;
  public readonly prewriteTypes = [PropertyType.MESH];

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
        BLITZKIT_MATERIALS_CAMOUFLAGE,
      );

      if (camouflage === null) continue;

      const texture = camouflage.getMaskTexture();

      if (texture === null) continue;

      const materialIndex = context.materialIndexMap.get(material)!;
      const materialDef = jsonDoc.json.materials![materialIndex];
      const maskTexture = context.createTextureInfoDef(
        texture,
        camouflage.getMaskTextureInfo()!,
      );

      materialDef.extensions ??= {};
      materialDef.extensions[BLITZKIT_MATERIALS_CAMOUFLAGE] = {
        maskTexture,
        scaleFactor: camouflage.getScaleFactor(),
        pbr: camouflage.getPbr(),
      } satisfies MaterialsCamouflageDef;
    }

    return this;
  }
}
