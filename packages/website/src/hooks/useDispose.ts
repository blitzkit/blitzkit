import { useLoader, type ObjectMap } from "@react-three/fiber";
import { useEffect } from "react";
import {
  Cache,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  ShaderMaterial,
  Texture,
} from "three";
import { GLTFLoader, type GLTF } from "three-stdlib";
import { BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION } from "../config/camouflages";
import { PatchedStandardMaterial } from "../core/maps/materials/patchedStandard";
import { camouflageSources } from "../three/camouflages/loader";

const users: Record<string, number> = {};

function disposeTexture(texture: Texture) {
  if (texture.source.data instanceof ImageBitmap) texture.source.data.close();

  texture.dispose();
}

export function useDispose(gltf: GLTF & ObjectMap, path: string) {
  useEffect(() => {
    if (path in users) {
      users[path]++;
    } else {
      users[path] = 1;
    }

    return () => {
      if (--users[path] > 0) return;

      gltf.scene.traverse((object) => {
        if (object instanceof Mesh) {
          if (
            object.material instanceof ShaderMaterial ||
            object.material instanceof PatchedStandardMaterial
          ) {
            for (const uniform of Object.values(object.material.uniforms)) {
              const map = uniform.value;

              if (!(map instanceof Texture) || map.isRenderTargetTexture) {
                continue;
              }

              disposeTexture(map);
            }

            object.material.dispose();
          }

          if (object.material instanceof MeshStandardMaterial) {
            const maps = [
              object.material.map,
              object.material.aoMap,
              object.material.envMap,
              object.material.bumpMap,
              object.material.alphaMap,
              object.material.lightMap,
              object.material.normalMap,
              object.material.emissiveMap,
              object.material.roughnessMap,
              object.material.metalnessMap,
              object.material.displacementMap,
            ];

            for (const map of maps) {
              if (map !== null) disposeTexture(map);
            }

            object.material.dispose();
          } else if (object.material instanceof MeshBasicMaterial) {
            for (const map of [object.material.map, object.material.lightMap]) {
              if (map !== null) disposeTexture(map);
            }

            object.material.dispose();
          } else if (!(object.material instanceof ShaderMaterial)) {
            throw new TypeError(
              `Unexpected material type: ${object.material.type}`,
            );
          }
        } else if (object instanceof Group || object instanceof Object3D) {
          // traverse will get children
        } else {
          throw new TypeError(`Unexpected object type: ${object}`);
        }
      });

      // no material slot holds the masks
      if (BLITZKIT_MATERIALS_CAMOUFLAGE_EXTENSION in gltf.parser.plugins) {
        for (const { mask } of camouflageSources(gltf).values()) {
          disposeTexture(mask);
        }
      }

      useLoader.clear(GLTFLoader, path);
      Cache.remove(path);
    };
  }, [gltf, path]);
}
