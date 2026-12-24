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
import { GLTFLoader } from "three-stdlib";
import { TRANSITION_ANIMATION_TIME } from "../components/Lighting";
import { PARTICLE_EFFECT_EXTENSION } from "../config/particles";
import { prepareMaterial } from "../core/blitzkit/jsxTree";
import {
  getTextureShifts,
  MaterialEffectsLoaderPlugin,
  type TextureShifts,
} from "../three/materialEffects/loader";
import { getDepthMaterial } from "../three/materialEffects/material";
import { ParticleEffectLoaderPlugin } from "../three/particles/loader";
import {
  createParticleSystem,
  type ParticleSystem,
} from "../three/particles/system";
import { nameOf } from "../core/blitzkit/skinTree";
import { Tankopedia } from "../stores/tankopedia";

export interface Skin {
  scene: Group;
  materials: Map<string, Material>;
  /** customization parts by the tank node they attach to */
  parts: Map<string, Object3D[]>;
  mixer?: AnimationMixer;
  particles: ParticleSystem;
  shifts: TextureShifts;
}

const skins = new Map<string, Promise<Skin>>();
const loadedSkins = new Map<string, Skin>();
const loader = new GLTFLoader()
  .register((parser) => new ParticleEffectLoaderPlugin(parser))
  .register((parser) => new MaterialEffectsLoaderPlugin(parser));

async function loadSkin(path: string) {
  const gltf = await loader.loadAsync(path);
  const materials: Material[] = await gltf.parser.getDependencies("material");
  const { sources } = gltf.parser.plugins[
    PARTICLE_EFFECT_EXTENSION
  ] as ParticleEffectLoaderPlugin;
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
    particles: createParticleSystem(sources),
    shifts: getTextureShifts(gltf),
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

  loadedSkins.set(path, skin);

  return skin;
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

    object.customDepthMaterial = getDepthMaterial(object.material);
    object.castShadow = true;
    object.receiveShadow = true;
    // bounds are from the bind pose
    if (object instanceof SkinnedMesh) object.frustumCulled = false;
  });
}

function skinPath(id: number, skin: number) {
  return alias("models_legendary", `${id}/skins/${skin}.glb`);
}

/** whether an already loaded skin of this tank has animations */
export function hasSkinAnimations(id: number, skin: number | undefined) {
  if (skin === undefined) return false;

  const path = skinPath(id, skin);

  if (!loadedSkins.has(path)) return false;

  const { mixer, shifts } = loadedSkins.get(path)!;

  return mixer !== undefined || shifts.size > 0;
}

// attachments load the same way as camouflages and can be shown with one
export function useSkin(id: number, loader: "skin" | "attachment" = "skin") {
  const requested = Tankopedia.use((state) => state.loaders[loader].requested);
  const loaded = Tankopedia.use((state) => state.loaders[loader].loaded);

  useEffect(() => {
    if (requested === Tankopedia.state.loaders[loader].loaded) return;

    const path = requested === undefined ? undefined : skinPath(id, requested);
    const cached = path === undefined || loadedSkins.has(path);
    let settled = false;

    if (!cached) {
      Tankopedia.mutate((draft) => {
        draft.revealed = false;
      });

      if (!skins.has(path)) skins.set(path, loadSkin(path));
    }

    // swaps halfway through the lighting transition
    Promise.all([
      path && skins.get(path),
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
    : loadedSkins.get(skinPath(id, loaded));
}
