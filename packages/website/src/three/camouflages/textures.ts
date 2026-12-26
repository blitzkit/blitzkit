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

interface CachedTexture {
  texture: Promise<Texture>;
  users: number;
}

const loader = new TextureLoader();
const cache = new Map<string, CachedTexture>();

async function loadTexture(url: string) {
  const texture = await loader.loadAsync(url);

  // the game's UVs, like the model's glTF textures
  texture.flipY = false;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  // the shader decodes colors itself, after animating them in sRGB
  texture.colorSpace = NoColorSpace;
  texture.needsUpdate = true;

  return texture;
}

function retainTexture(texture: CamouflageTexture) {
  if (texture.path === "") return Promise.resolve(null);

  const url = camouflageTextureURL(texture);

  if (!cache.has(url)) cache.set(url, { texture: loadTexture(url), users: 0 });

  const cached = cache.get(url)!;

  cached.users++;

  return cached.texture;
}

function releaseTexture(texture: CamouflageTexture) {
  if (texture.path === "") return;

  const url = camouflageTextureURL(texture);
  const cached = cache.get(url)!;

  cached.users--;

  if (cached.users > 0) return;

  cache.delete(url);
  cached.texture.then(
    (loaded) => loaded.dispose(),
    // whoever retained it already got the error, and there's nothing to free
    () => {},
  );
}

function layerTextures(layer: TiledDecalLayer) {
  return {
    colorMap: { map: CamouflageTextureMap.Color, path: layer.colorMap },
    alphaMap: { map: CamouflageTextureMap.Alpha, path: layer.colorMap },
    normalMap: { map: CamouflageTextureMap.Normal, path: layer.normalMap },
    roughnessMetallicMap: {
      map: CamouflageTextureMap.RoughnessMetallic,
      path: layer.rmMap,
    },
  };
}

/** Every call needs a matching releaseCamouflageLayer, even if it rejects */
export async function retainCamouflageLayer(layer: TiledDecalLayer) {
  const textures = layerTextures(layer);
  const [colorMap, alphaMap, normalMap, roughnessMetallicMap] =
    await Promise.all([
      retainTexture(textures.colorMap),
      retainTexture(textures.alphaMap),
      retainTexture(textures.normalMap),
      retainTexture(textures.roughnessMetallicMap),
    ]);

  return { colorMap, alphaMap, normalMap, roughnessMetallicMap };
}

export function releaseCamouflageLayer(layer: TiledDecalLayer) {
  for (const texture of Object.values(layerTextures(layer))) {
    releaseTexture(texture);
  }
}
