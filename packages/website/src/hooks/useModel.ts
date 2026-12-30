import { alias } from "@blitzkit/core";
import { useLoader } from "@react-three/fiber";
import { GLTFLoader, type GLTFParser } from "three-stdlib";
import { BlitzkitMaterialsCamouflageLoaderPlugin } from "../three/camouflages/loader";
import { useDispose } from "./useDispose";

// useLoader shares one loader, which only skips callbacks it already has
function createCamouflagePlugin(parser: GLTFParser) {
  return new BlitzkitMaterialsCamouflageLoaderPlugin(parser);
}

function extendLoader(loader: GLTFLoader) {
  loader.register(createCamouflagePlugin);
}

export function useModel(id: number) {
  const path = alias("models_tanks", `${id}/model.glb`);
  const gltf = useLoader(GLTFLoader, path, extendLoader);

  useDispose(gltf, path);

  return gltf;
}
