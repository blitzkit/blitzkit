import type { AbstractVFS } from "@blitzkit/vfs";
import { texturePaths } from "../images/readTexture";
import { parseHierarchies, Sc2ReadStream, type SC2 } from "../streams";
import { isOmittedMesh } from "./extractModel";
import { listMaterialTextures } from "./materials";
import { findSprite } from "./particles/gltf";
import { particleEmitters, readParticleEffect } from "./particles/read";
import { listParticleSprites } from "./particles/sprites";
import { motionPath } from "./skeleton";
import { replayGarage } from "./switcherStates";

// What making a model reads, and what it looks for but doesn't find
export class ModelFiles {
  read = new Set<string>();
  missing = new Set<string>();

  constructor(private vfs: AbstractVFS) {}

  // The files `extractModel` needs
  async addModel(path: string, isPart = false, preset?: string) {
    this.read.add(`${path}.scg`);

    const sc2 = await this.addSc2(path);

    await this.addMaterials(sc2, path, undefined, !isPart);

    if (!isPart) return;

    await this.addParticleEffects(sc2, preset);

    parseHierarchies(sc2["#hierarchy"], null, (_, components) => {
      for (const component of components) {
        if (component["comp.typename"] !== "MotionComponent") continue;

        const file = component["motion.filepath"];

        if (file !== undefined) this.read.add(motionPath(path, file));
      }

      return null;
    });
  }

  async addSc2(path: string) {
    const sc2Path = `${path}.sc2`;
    const file = await this.vfs.file(sc2Path);

    this.read.add(sc2Path);

    return new Sc2ReadStream(file.buffer as ArrayBuffer).sc2();
  }

  // The files `extractMaterials` needs
  async addMaterials(
    sc2: SC2,
    path: string,
    config: string | undefined,
    takesCamouflages: boolean,
  ) {
    const textures = listMaterialTextures(sc2, path, config, takesCamouflages);

    for (const texture of textures) await this.addTexture(texture);
  }

  // The files `readTexture` needs
  async addTexture(path: string) {
    const { dds, pvr } = texturePaths(path);

    if ((await this.vfs.resolve(dds)) !== null) {
      this.read.add(dds);
      return;
    }

    this.missing.add(dds);
    this.read.add(pvr);
  }

  private async addParticleEffects(sc2: SC2, preset?: string) {
    const { effects } = replayGarage(sc2, preset);
    const emitters = particleEmitters(sc2);
    const sprites = new Set<string>();

    parseHierarchies(sc2["#hierarchy"], null, (hierarchy, components) => {
      if (isOmittedMesh(hierarchy.name)) return;
      if (!effects.has(hierarchy)) return null;

      for (const component of components) {
        if (component["comp.typename"] !== "ParticleEffectComponent") continue;

        const read = readParticleEffect(component, emitters, true);
        const effect = { delay: 0, emitters: read };

        for (const sprite of listParticleSprites(effect)) sprites.add(sprite);
      }

      return null;
    });

    for (const sprite of sprites) {
      const { image, frame } = await findSprite(this.vfs, sprite);
      const atlas = `${sprite}.txt`;

      this.read.add(image);

      if (frame === null) this.missing.add(atlas);
      else this.read.add(atlas);
    }
  }
}
