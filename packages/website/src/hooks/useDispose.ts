import { useLoader, type ObjectMap } from "@react-three/fiber";
import { castArray } from "lodash-es";
import { useEffect } from "react";
import { Cache, Group, Mesh, MeshStandardMaterial, Object3D } from "three";
import { GLTFLoader, type GLTF } from "three-stdlib";
import { EffectMaterial } from "../three/materialEffects/material";

const users: Record<string, number> = {};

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

            if (object.material instanceof EffectMaterial) {
              const { reflection } = object.material;

              maps.push(reflection?.cubemap ?? null, reflection?.mask ?? null);
            }

            for (const map of maps) {
              if (!map) continue;

              // a cubemap has one for each face
              for (const image of castArray(map.source.data)) {
                if (image instanceof ImageBitmap) image.close();
              }

              map.dispose();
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

      useLoader.clear(GLTFLoader, path);
      Cache.remove(path);
    };
  }, [gltf, path]);
}
