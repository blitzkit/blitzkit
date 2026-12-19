import { alias } from "@blitzkit/core";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader, MeshoptDecoder } from "three-stdlib";
import { PARTICLE_EFFECT_EXTENSION } from "../config/particles";
import { ParticleEffectLoaderPlugin } from "../three/particles/loader";
import { useDispose } from "./useDispose";

export function useMapModel(id: number) {
  const path = alias("models_maps", `${id}/model.glb`);
  const gltf = useLoader(GLTFLoader, path, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder());
    loader.register((parser) => new ParticleEffectLoaderPlugin(parser));
  });
  const { sources } = gltf.parser.plugins[
    PARTICLE_EFFECT_EXTENSION
  ] as ParticleEffectLoaderPlugin;

  useDispose(gltf, path);

  return { gltf, particleSources: sources };
}
