import { alias } from "@blitzkit/core";
import { useLoader } from "@react-three/fiber";
import { useEffect } from "react";
import { GLTFLoader, type GLTFParser } from "three-stdlib";
import {
  getParticleSources,
  ParticleEffectLoaderPlugin,
} from "../three/particles/loader";
import { useDispose } from "./useDispose";

const animatedModels = new Set<number>();

// declared once, as the loader is shared and skips callbacks it already has
function createParticlesPlugin(parser: GLTFParser) {
  return new ParticleEffectLoaderPlugin(parser);
}

function registerPlugins(loader: GLTFLoader) {
  loader.register(createParticlesPlugin);
}

// Whether an already loaded tank moves without a skin. It isn't reactive, but
// the switcher renders again once Lighting shows the controls, after the load.
export function hasModelAnimations(id: number) {
  return animatedModels.has(id);
}

export function useModel(id: number) {
  const path = alias("models_tanks", `${id}/model.glb`);
  const gltf = useLoader(GLTFLoader, path, registerPlugins);

  useDispose(gltf, path);

  useEffect(() => {
    if (gltf.animations.length > 0 || getParticleSources(gltf).length > 0) {
      animatedModels.add(id);
    }
  }, [gltf, id]);

  return gltf;
}
