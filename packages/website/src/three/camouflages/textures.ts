import type { TiledDecalLayer } from "@blitzkit/core";
import {
  NoColorSpace,
  RepeatWrapping,
  TextureLoader,
  type Texture,
} from "three";
import {
  camouflageTextureURL,
  CamouflageTextureMap,
  type CamouflageTexture,
} from "../../core/blitzkit/camouflageTextures";

const loader = new TextureLoader();
const textures = new Map<string, Promise<Texture>>();

function loadTexture(texture: CamouflageTexture) {
  const url = camouflageTextureURL(texture);

  if (textures.has(url)) return textures.get(url)!;

  const loaded = loader.loadAsync(url).then((loadedTexture) => {
    // the game's UVs, like the model's glTF textures
    loadedTexture.flipY = false;
    loadedTexture.wrapS = RepeatWrapping;
    loadedTexture.wrapT = RepeatWrapping;
    // the shader decodes colors itself, after animating them in sRGB
    loadedTexture.colorSpace = NoColorSpace;
    loadedTexture.needsUpdate = true;

    return loadedTexture;
  });

  textures.set(url, loaded);

  // a failed load can be retried
  loaded.catch(() => textures.delete(url));

  return loaded;
}

function loadOptionalTexture(map: CamouflageTextureMap, path: string) {
  if (path === "") return Promise.resolve(null);

  return loadTexture({ map, path });
}

export async function loadCamouflageLayer(layer: TiledDecalLayer) {
  const [colorMap, alphaMap, normalMap, roughnessMetallicMap] =
    await Promise.all([
      loadTexture({ map: CamouflageTextureMap.Color, path: layer.colorMap }),
      loadTexture({ map: CamouflageTextureMap.Alpha, path: layer.colorMap }),
      loadOptionalTexture(CamouflageTextureMap.Normal, layer.normalMap),
      loadOptionalTexture(CamouflageTextureMap.RoughnessMetallic, layer.rmMap),
    ]);

  return { colorMap, alphaMap, normalMap, roughnessMetallicMap };
}
