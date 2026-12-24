import { times } from "lodash-es";
import {
  CubeTexture,
  MeshStandardMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  type Texture,
} from "three";
import type { GLTF, GLTFLoaderPlugin, GLTFParser } from "three-stdlib";
import { MATERIAL_EFFECTS_EXTENSION } from "../../config/materialEffects";
import { EffectMaterial, type Reflection } from "./material";
import type { MaterialEffectsDef, ReflectionDef } from "./types";

const MAPS = [
  "map",
  "aoMap",
  "emissiveMap",
  "metalnessMap",
  "normalMap",
  "roughnessMap",
] as const;

interface TextureInfoDef {
  index: number;
}

interface TextureShift {
  speed: Vector2;
  movesShadow: boolean;
}

export type TextureShifts = Map<Texture, TextureShift>;

export class MaterialEffectsLoaderPlugin implements GLTFLoaderPlugin {
  readonly name = MATERIAL_EFFECTS_EXTENSION;
  readonly parser: GLTFParser;
  readonly shifts: TextureShifts = new Map();
  private readonly cubemaps = new Map<number, Promise<CubeTexture>>();

  constructor(parser: GLTFParser) {
    this.parser = parser;
  }

  getMaterialType(materialIndex: number) {
    const effects = this.effects(materialIndex);
    const isPlain =
      effects?.displacement === undefined && effects?.reflection === undefined;

    return isPlain ? null : EffectMaterial;
  }

  async extendMaterialParams(
    materialIndex: number,
    parameters: Record<string, unknown>,
  ) {
    const effects = this.effects(materialIndex);

    if (effects === undefined) return;

    const { alphaMask, displacement, reflection } = effects;

    if (alphaMask !== undefined) {
      await this.parser.assignTexture(parameters, "alphaMap", {
        ...alphaMask,

        texCoord: 1,
      });
    }

    if (displacement !== undefined) {
      const mapDef = {
        ...displacement.map,

        texCoord: 1,
      };
      // a copy, for being on the second uvs
      const map = (await this.parser.assignTexture(
        parameters,
        "displacementMap",
        mapDef,
      )) as unknown as Texture;
      const speed = new Vector2().fromArray(displacement.speed);

      map.offset.fromArray(displacement.offset);
      map.repeat.fromArray(displacement.repeat);
      parameters.displacementScale = displacement.scale;
      this.shifts.set(map, { speed, movesShadow: true });
    }

    if (reflection !== undefined) {
      parameters.reflection = await this.loadReflection(reflection);
    }
  }

  async afterRoot() {
    // camouflages' materials are on no mesh, so nothing has loaded them yet
    await this.parser.getDependencies("material");

    for (const [material, reference] of this.parser.associations) {
      if (
        !(material instanceof MeshStandardMaterial) ||
        reference.materials === undefined
      ) {
        continue;
      }

      const shift = this.effects(reference.materials)?.shift;

      if (shift === undefined) continue;

      const speed = new Vector2().fromArray(shift);

      for (const name of MAPS) {
        const map = material[name];

        if (map === null) continue;

        // still materials may share the texture
        const moving = map.clone();

        material[name] = moving;
        this.shifts.set(moving, {
          speed,
          movesShadow: name === "map" && material.alphaTest > 0,
        });
      }
    }
  }

  private effects(materialIndex: number) {
    const { extensions } = this.parser.json.materials[materialIndex];

    return extensions?.[MATERIAL_EFFECTS_EXTENSION] as
      MaterialEffectsDef<TextureInfoDef> | undefined;
  }

  private async loadReflection({
    cubemap,
    mask,
    fresnel,
    intensity,
  }: ReflectionDef<TextureInfoDef>) {
    if (!this.cubemaps.has(cubemap.index)) {
      this.cubemaps.set(cubemap.index, this.loadCubemap(cubemap.index));
    }

    const reflection: Reflection = {
      cubemap: await this.cubemaps.get(cubemap.index)!,
      fresnel: new Vector3().fromArray(fresnel),
      intensity,
    };

    if (mask !== undefined) {
      reflection.mask = await this.parser.getDependency("texture", mask.index);
    }

    return reflection;
  }

  private async loadCubemap(index: number) {
    const strip: Texture = await this.parser.getDependency("texture", index);
    const image = strip.image as ImageBitmap;
    const size = image.height;
    const faces = await Promise.all(
      times(image.width / size, (face) =>
        createImageBitmap(image, face * size, 0, size, size),
      ),
    );
    const cubemap = new CubeTexture(faces);

    cubemap.colorSpace = SRGBColorSpace;
    cubemap.needsUpdate = true;

    return cubemap;
  }
}

export function getTextureShifts({ parser }: Pick<GLTF, "parser">) {
  const { shifts } = parser.plugins[
    MATERIAL_EFFECTS_EXTENSION
  ] as MaterialEffectsLoaderPlugin;

  return shifts;
}
