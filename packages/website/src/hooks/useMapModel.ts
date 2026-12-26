import { alias } from "@blitzkit/core";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader, MeshoptDecoder } from "three-stdlib";
import { BLITZKIT_PARTICLE_EFFECT_EXTENSION } from "../config/particles";
import { BlitzkitParticleEffectLoaderPlugin } from "../three/particles/loader";
import { useDispose } from "./useDispose";

export function useMapModel(id: number) {
  const path = alias("models_maps", `${id}/model.glb`);
  const gltf = useLoader(GLTFLoader, path, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder());
    loader.register((parser) => new BlitzkitParticleEffectLoaderPlugin(parser));
  });
  const { sources } = gltf.parser.plugins[
    BLITZKIT_PARTICLE_EFFECT_EXTENSION
  ] as BlitzkitParticleEffectLoaderPlugin;

  useDispose(gltf, path);

  return { gltf, particleSources: sources };
}
