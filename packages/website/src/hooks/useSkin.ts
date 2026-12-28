import { alias } from "@blitzkit/core";
import { useEffect } from "react";
import {
  AnimationMixer,
  Mesh,
  MeshStandardMaterial,
  ShaderMaterial,
  SkinnedMesh,
  type Group,
  type Material,
  type Object3D,
} from "three";
import { GLTFLoader, SkeletonUtils, type GLTF } from "three-stdlib";
import { TRANSITION_ANIMATION_TIME } from "../components/Lighting";
import { BLITZKIT_PARTICLE_EFFECT_EXTENSION } from "../config/particles";
import { prepareMaterial } from "../core/blitzkit/jsxTree";
import {
  BlitzkitParticleEffectLoaderPlugin,
  type BlitzkitParticleEffectSource,
} from "../three/particles/loader";
import {
  createParticleSystem,
  type ParticleSystem,
} from "../three/particles/system";
import { nameOf } from "../core/blitzkit/skinTree";
import { Tankopedia } from "../stores/tankopedia";

export enum SkinLoader {
  Skin = "skin",
  Attachment = "attachment",
}

export interface Skin {
  scene: Group;
  materials: Map<string, Material>;
  /** customization parts by the tank node they attach to */
  parts: Map<string, Object3D[]>;
  mixer?: AnimationMixer;
  particles: ParticleSystem;
}

const skins = new Map<string, Promise<Skin>>();
const loadedSkins = new Map<string, Skin>();
const loader = new GLTFLoader().register(
  (parser) => new BlitzkitParticleEffectLoaderPlugin(parser),
);
// placements and parts are shared by every attachment that uses them
const gltfs = new Map<string, Promise<GLTF>>();

function loadGltf(path: string) {
  if (!gltfs.has(path)) gltfs.set(path, loader.loadAsync(path));

  return gltfs.get(path)!;
}

function particleSources({ parser }: GLTF) {
  const { sources } = parser.plugins[
    BLITZKIT_PARTICLE_EFFECT_EXTENSION
  ] as BlitzkitParticleEffectLoaderPlugin;

  return sources;
}

// a clone keeps its original's order, which is how their nodes pair up
function cloneParticleSources(gltf: GLTF, clone: Object3D) {
  const originals: Object3D[] = [];
  const clones: Object3D[] = [];

  gltf.scene.traverse((object) => originals.push(object));
  clone.traverse((object) => clones.push(object));

  return particleSources(gltf).map(({ node, effect }) => ({
    node: clones[originals.indexOf(node)],
    effect,
  }));
}

async function loadSkin(path: string) {
  const gltf = await loader.loadAsync(path);
  const materials: Material[] = await gltf.parser.getDependencies("material");
  const skin = {
    scene: gltf.scene,
    materials: new Map(
      materials
        .filter((material) => material.userData.camouflage)
        .map((material) => [material.name, material]),
    ),
    // taken now because rendering moves the parts out of the scene
    parts: new Map(
      gltf.scene.children.map((target) => [target.name, [...target.children]]),
    ),
    mixer:
      gltf.animations.length > 0 ? new AnimationMixer(gltf.scene) : undefined,
    particles: createParticleSystem(particleSources(gltf), null),
  };

  // bound now for the same reason, every exported clip loops in the garage
  for (const clip of gltf.animations) skin.mixer!.clipAction(clip).play();

  for (const parts of skin.parts.values()) {
    for (const part of parts) preparePart(part);
  }

  // GLTFLoader only flips the normal maps of the meshes it builds, and exported
  // models have no tangents, so these need the flip as well
  for (const material of skin.materials.values()) {
    if (!(material instanceof MeshStandardMaterial)) continue;

    material.normalScale.y *= -1;
  }

  return skin satisfies Skin;
}

// a tank's placement of the attachment, with each slot filled by its part
async function loadAttachment(id: number, attachment: number) {
  const placements = await loadGltf(attachmentPlacementsPath(id));
  const scene = placements.scenes.find(
    (scene) => scene.userData.attachment === attachment,
  )!;
  const slots: Object3D[] = [];

  scene.traverse((object) => {
    if (object.userData.part !== undefined) slots.push(object);
  });

  const parts = await Promise.all(
    slots.map((slot) => loadGltf(attachmentPartPath(slot.userData.part))),
  );
  const mixer = new AnimationMixer(scene);
  const sources: BlitzkitParticleEffectSource[] = [];
  let animated = false;

  for (let index = 0; index < slots.length; index++) {
    const slot = slots[index];
    const part = parts[index];
    const clone = SkeletonUtils.clone(part.scene);

    sources.push(...cloneParticleSources(part, clone));
    slot.add(...clone.children);

    // bound to this slot's copy, since a part can fill several slots
    for (const clip of part.animations) {
      mixer.clipAction(clip, slot).play();
      animated = true;
    }
  }

  const skin = {
    scene,
    materials: new Map<string, Material>(),
    // taken now because rendering moves the parts out of the scene
    parts: new Map(
      scene.children.map((target) => [
        target.userData.target as string,
        [...target.children],
      ]),
    ),
    mixer: animated ? mixer : undefined,
    particles: createParticleSystem(sources, null),
  };

  for (const parts of skin.parts.values()) {
    for (const part of parts) preparePart(part);
  }

  return skin satisfies Skin;
}

// parts render as they are, so what jsxTree and skinTree would do happens here
function preparePart(part: Object3D) {
  part.traverse((object) => {
    if (object.userData.state !== undefined) {
      for (const child of object.children) {
        child.visible = nameOf(child) === object.userData.state;
      }
    }

    if (!(object instanceof Mesh)) return;

    // particles draw themselves and cast no shadows
    if (object.material instanceof ShaderMaterial) return;

    prepareMaterial(object.material);

    object.castShadow = true;
    object.receiveShadow = true;
    // bounds are from the bind pose
    if (object instanceof SkinnedMesh) object.frustumCulled = false;
  });
}

function attachmentPlacementsPath(id: number) {
  return alias("models_legendary", `tanks/${id}/attachments.glb`);
}

function attachmentPartPath(part: string) {
  return alias("models_legendary", `attachments/${part}.glb`);
}

function skinPath(id: number, skin: number) {
  return alias("models_legendary", `tanks/${id}/skins/${skin}.glb`);
}

function skinKey(id: number, loader: SkinLoader, skin: number) {
  switch (loader) {
    case SkinLoader.Skin:
      return skinPath(id, skin);

    case SkinLoader.Attachment:
      return `${attachmentPlacementsPath(id)}#${skin}`;
  }
}

function loadAnySkin(id: number, loader: SkinLoader, skin: number) {
  switch (loader) {
    case SkinLoader.Skin:
      return loadSkin(skinPath(id, skin));

    case SkinLoader.Attachment:
      return loadAttachment(id, skin);
  }
}

async function keepSkin(id: number, loader: SkinLoader, skin: number) {
  const loaded = await loadAnySkin(id, loader, skin);

  loadedSkins.set(skinKey(id, loader, skin), loaded);

  return loaded;
}

/** whether an already loaded skin of this tank has animations */
export function hasSkinAnimations(
  id: number,
  loader: SkinLoader,
  skin: number | undefined,
) {
  return (
    skin !== undefined &&
    loadedSkins.get(skinKey(id, loader, skin))?.mixer !== undefined
  );
}

// attachments load the same way as camouflages and can be shown with one
export function useSkin(id: number, loader: SkinLoader) {
  const requested = Tankopedia.use((state) => state.loaders[loader].requested);
  const loaded = Tankopedia.use((state) => state.loaders[loader].loaded);

  useEffect(() => {
    if (requested === Tankopedia.state.loaders[loader].loaded) return;

    const key =
      requested === undefined ? undefined : skinKey(id, loader, requested);
    const cached = key === undefined || loadedSkins.has(key);
    let settled = false;

    if (!cached) {
      Tankopedia.mutate((draft) => {
        draft.revealed = false;
      });

      if (!skins.has(key)) skins.set(key, keepSkin(id, loader, requested!));
    }

    // swaps halfway through the lighting transition
    Promise.all([
      key === undefined ? undefined : skins.get(key),
      new Promise((resolve) =>
        setTimeout(resolve, TRANSITION_ANIMATION_TIME * 1e3),
      ),
    ]).then(() => {
      if (settled) return;

      settled = true;
      Tankopedia.mutate((draft) => {
        draft.loaders[loader].loaded = requested;
        if (!cached) draft.revealed = true;
      });
    });

    return () => {
      if (settled) return;

      settled = true;

      if (cached) return;

      Tankopedia.mutate((draft) => {
        draft.revealed = true;
      });
    };
  }, [id, loader, requested]);

  return loaded === undefined
    ? undefined
    : loadedSkins.get(skinKey(id, loader, loaded));
}
