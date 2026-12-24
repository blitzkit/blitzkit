import { useLoader, type ObjectMap } from "@react-three/fiber";
import { useEffect } from "react";
import {
  Cache,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  type Texture,
} from "three";
import { GLTFLoader, type GLTF } from "three-stdlib";
import { getParticleSources } from "../three/particles/loader";
import { listParticleSprites } from "../three/particles/sprites";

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
          } else {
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

      for (const { effect } of getParticleSources(gltf)) {
        for (const sprite of listParticleSprites(effect)) {
          disposeTexture(sprite);
        }
      }

      useLoader.clear(GLTFLoader, path);
      Cache.remove(path);
    };
  }, [gltf, path]);
}
