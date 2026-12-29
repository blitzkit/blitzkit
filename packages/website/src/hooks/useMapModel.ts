import { alias } from "@blitzkit/core";
import { useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader, MeshoptDecoder } from "three-stdlib";
import { BLITZKIT_PARTICLE_EFFECT_EXTENSION } from "../config/particles";
import { loadKtx2Textures } from "../three/ktx2Loader";
import { BlitzkitParticleEffectLoaderPlugin } from "../three/particles/loader";
import { useDispose } from "./useDispose";

export function useMapModel(id: number) {
  const path = alias("models_maps", `${id}/model.glb`);
  const gl = useThree((state) => state.gl);
  const gltf = useLoader(GLTFLoader, path, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder());
    loadKtx2Textures(loader, gl);
    loader.register((parser) => new BlitzkitParticleEffectLoaderPlugin(parser));
  });
  const { sources } = gltf.parser.plugins[
    BLITZKIT_PARTICLE_EFFECT_EXTENSION
  ] as BlitzkitParticleEffectLoaderPlugin;

  useDispose(gltf, path);

  return { gltf, particleSources: sources };
}
