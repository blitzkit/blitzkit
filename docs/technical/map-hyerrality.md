# Map hyperreality

The maps tool draws maps the way Tankopedia draws tanks: three.js' own materials and lights, fed with the game's data. It doesn't copy the game's rendering, and it adds nothing the game doesn't have.

Keep this file up to date when the rendering changes.

## Rules

- Everything drawn comes from the game's files. No made-up lights or detail.
- Stock three.js materials and lights. A `MeshStandardMaterial` is patched only when three.js has no way to express the data, which is the terrain, the grass, the leaves that turn to the camera, the baked sun shadows of PBR objects, PBR decals, detail textures and the land around Sierra Picada.
- No post-processing.

## Which maps have it

All of them. There are two kinds:

- **PBR**: desert_train (2 and variants), erlenberg (3 and variants), picada (16), pliego (20) and lagoon (26). They have a PBR landscape (`tileAlbedoHeightArray`), and most of their materials have normal, roughness, metalness and occlusion maps.
- **The rest**: just an albedo and baked light. They are drawn with that light, so they look close to the game. Only their trees are lit by the sun and the sky.

These still use the ports of the game's shaders: the sky, water, particles, alpha masks, flow maps, `BLEND_BY_ANGLE` and moving textures (smoke, waterfalls, light rays, clouds).

## What the game gives and where it goes

| Game data                                       | three.js                                       |
| ----------------------------------------------- | ---------------------------------------------- |
| `baseColorMap`, `baseColorFactor`               | `map`, `color`                                 |
| `albedo`, `flatColor`                           | `map`, `color` of a `MeshBasicMaterial`        |
| `lightmap`, `decal`                             | `lightMap` of a `MeshBasicMaterial`            |
| Occlusion and tint in the vertices of trees     | Vertex colors                                  |
| Sunlight in `pbrLightmap`                       | Patched, dims the sun                          |
| `baseNormalMap`, `normalScale`                  | `normalMap`, `normalScale`                     |
| `baseRMMap` or `roughnessAOMap`                 | `roughnessMap`, `metalnessMap`                 |
| `pbrLightmap`, else `miscMap`, `roughnessAOMap` | `aoMap`                                        |
| `emissiveColor`                                 | `emissive`, `emissiveIntensity`, `emissiveMap` |
| `cubemap`, `envReflectionMask`                  | `envMap`, `specularMap` of the basic material  |
| Detail textures                                 | Patched                                        |
| `sto.SHCoeff` of trees                          | Instance colors                                |
| `DirectionalLightComponent`                     | `DirectionalLight` color, intensity, direction |
| `IBLComponent`'s specular cubemap               | `scene.environment`                            |
| Scene fog color, start, end, density            | `Fog` or `FogExp2`                             |
| Landscape tiles, mask, global maps, heightmap   | Patched `MeshStandardMaterial`                 |

There is no tone mapping, because the game has none and its lights are tuned for that. Tankopedia's `ACESFilmicToneMapping` was tried first and made the shadows much too dark: a dark rock in the shade went from (42, 56, 70) to (24, 40, 57).

`IBLComponent`'s diffuse cubemap is unused. Desert Sands' is close to what three.js works out from the specular one. Its multiplier and gamma are unused too, since the game's shaders never read them.

The cubemaps are linear, not sRGB. Their files aren't flagged as sRGB while every PBR base color is, and the diffuse one is the specular one blurred only if both are read as linear. Reading them as sRGB made all shade dark and far too blue.

The colors of the landscapes that aren't PBR have the tint of the game's light in them, blue in the shade and yellow in the sun. Its brightness is in their alpha, except on the three "mod. 2014" maps (83, 85 and 89), where it is in the colors too.

### Baked light

The shadows of the scenery are the game's baked ones, on every map.

- **PBR materials** (and `BlinnPhong`) are lit by three.js' sun and environment. `pbrLightmap` holds occlusion, which goes in `aoMap`, and how much sun gets there. three.js has no slot for the shadows of a light that is otherwise real, so `sunlitObject.ts` multiplies the sun by it. The PBR terrain does the same with `pbrLandscapeLightmap`.
- **Other objects** have sun, sky and shadows baked together in one lightmap. They are a stock `MeshBasicMaterial` with that in its `lightMap` slot, which ignores the sun and the environment. Those without a lightmap show their texture as it is, as in the game.
- **Other terrain and grass** have the light in their colors. They are patched to show those, darkened only by the shadows of tanks.
- **PBR decals** (`PBR_DECAL`), like the slabs under Sierra Picada's trailers and the paving of Castilla, lie on the terrain and take its color, roughness and baked light.

### Detail, glow and reflections

- **Detail** (`PBR_DETAIL`): the land around Desert Sands, Middleburg and Castilla repeats a second set of textures up close. Its color is a factor around a half gray, so it's read as it is stored, not as sRGB, which made the land too dark.
- **Paint** (`MeshPaint`): the storage roofs of Sierra Picada blend in a second set of textures by the alpha of their vertices.
- **Detail of older maps** (`Detail.material`): the same factor on a `MeshBasicMaterial`.
- **Glow** (`EMISSIVE_COLOR`): the sign of Sierra Picada's gas station.
- **Reflections**: windows and metal of the older maps 12, 13, 14, 40 and 72 mix in the game's cubemap by its mask, with nothing patched. The exporter bakes how bright they are into the cubemap.

`MAP_LIGHTMAP_INTENSITY` is the game's doubling of lightmaps, moved from stored to linear colors.

### Trees

Trees and bushes are standard materials on every map, lit by the sun and the environment. A tree is any `SpeedTreeObject`, or a mesh without normals. `materials/tree.ts` patches in the one thing three.js can't do: leaves that turn to the camera and sway.

This was tried once before and looked bad, with the leaves facing away from the sun nearly black. The environment was still read as sRGB then, which made all shade much too dark.

- **Normals**: only the PBR trees have them. The others get them from the exporter (`treeGeometry.ts`): leaves of `SphericalLit` trees point away from the middle of the tree, like in the game, and trunks use their own surface. Leaves of the other trees point away from its base. The game doesn't shade those at all, as their shade is already in their vertex colors, and from the middle the lower half of Falls Creek's firs faced down and was nearly black. `normalSphereBend` of the PBR trees is ported.
- **Occlusion and tint**: the vertex colors, with `treeLeafColorMul` and the occlusion properties.
- **Baked light**: `sto.SHCoeff` is how much light reaches a whole `SphericalLit` tree. Three.js shades the tree, so only its brightest direction is used, as the color of the instance. It is only baked on maps 14, 31, 38, 40 and 42. Elsewhere it is exactly 1.
- **From far away**: trees turn into flat pictures of themselves, with the light in the picture. They show it as it is. Lighting them again made Castilla's trees go dark past 50 m.
- **Brightness**: textures of trees that aren't PBR already look like they do in sunlight. The exporter scales their color down by the light level ground gets, so what faces the sun shows its texture as it is.

### Shadows

Only the tanks at the spawns cast real shadows, since everything else has its own baked. The shadow map is drawn once, and again only when the game mode changes. Real shadows for the scenery, blurred by distance with PCSS, were tried and dropped for the game's own.

Their covers are open below, so they cast from their front faces. By default three.js casts from back faces, which let the sun shine through them and left a gap next to the tanks. `MAP_SHADOW_BIAS` is in meters; it used to be a fraction of the shadow camera's depth, which came to 0.9 m.

## Changes

### Exporter (`packages/website/src/core/maps/exporter`)

- `standardMaterials.ts` (new): turns the game's materials into plain glTF materials and decides which stay ported (`isPorted`).
- `standardTerrain.ts` (new): exports the PBR landscapes' textures. Each tile texture array is one KTX2 texture with a layer per tile: color and height, the normal's x and y, and roughness and occlusion.
- `core/textures/encodeTexture.ts`, `core/textures/worker.ts` (new): encode KTX2 textures on worker threads and cache them in `temp/textures`.
- `tiledTerrain.ts` (new): exports the other landscapes' textures and the brightness of their baked light.
- `environment.ts` (new): converts the specular cubemap to an equirectangular image and exports the sun. The image is stored in the sky material's emissive slot. Also scales the colors of the trees that aren't PBR.
- `treeGeometry.ts` (new): the normals and vertex colors of trees.
- `sceneComponents.ts` (new): the scene component lookup, moved out of `fog.ts`.
- `terrain.ts`: no longer works the sun's direction out from lightmaps. It comes from the light itself.
- `terrain.ts`: spaces the samples like the client's `Heightmap::GetPoint`, a size-th of the map apart with the last ones repeated. They used to be stretched to fill the map, up to a sample off, which showed the ground's black baked light along pavements. With the client's spacing, nearly every spawn is on the ground to the centimeter.
- `tileTextures.ts` (new): the landscape's tile arrays, shared with the land around the map.
- `posters.ts` (deleted): replaced the game's billboards with our own.
- `scene.ts`: tells trees apart from the rest, and no longer marks the scenery the game flags as shadow casters.
- `materials.ts`: shares materials that differ only in their part of a lightmap.
- `primitive.ts`: winds double-sided triangles of standard objects along their own normals, since three.js flips the normals of back faces.
- `textures.ts`: new formats that unpack the game's packed channels.

### Viewer (`packages/website/src/core/maps`)

- `materials/patchedStandard.ts` (new): a `MeshStandardMaterial` with patches, the base of everything patched.
- `materials/standard.ts` (new): picks the terrain or grass material, or keeps the one `GLTFLoader` made.
- `materials/unlitObject.ts` (new): objects with baked light, on `MeshBasicMaterial`.
- `materials/sunlitObject.ts` (new): the baked sun shadows of PBR objects.
- `materials/tree.ts` (new): turns and sways the leaves.
- `materials/object.ts`: no longer draws trees.
- `materials/bakedLight.ts` (new): shows the baked light of the terrain and grass that aren't PBR.
- `materials/standardTerrain.ts`, `materials/tiledTerrain.ts` (new): blend the 4 tiles of PBR and other landscapes.
- `materials/landscapeVertex.ts` (new): the terrain's level of detail vertex code, shared by both.
- `materials/standardGrass.ts` (new): shrinks far grass and colors it like the ground.
- `materials/decalObject.ts` (new): the color, roughness and baked light PBR decals take from the terrain.
- `materials/outland.ts` (new): the land around Sierra Picada, which blends two of the landscape's tiles.
- `batching.ts`: objects keep their last level of detail at any distance. The game hides many of them past 600 to 1000 m, which its players never get to but our camera does.
- `materials/patchedStandard.ts`: PBR materials can scroll their textures. Middleburg's fountain needs it: its water was sent to a ported shader that couldn't draw it, and went missing.
- `materials/tree.ts`: leaf cards keep their depth around their pivot. They were all flattened onto one plane, where they flickered through each other.
- `packages/core/src/streams/dds.ts`: one of the alpha values of BC3 textures decoded as 0 instead of 255. That made spots in Sierra Picada's grass mirror smooth. A few tank textures had it too, like the E 100's.
- `cameraNear.ts` (new): moves the near plane away with the distance. At a fixed 1 m, depth was too coarse from afar and buildings flickered: at 550 m, 742 pixels came out wrong, now 27.
- `materials/grass.ts`, `materials/terrain.ts` (deleted): the ports these replace.
- `standardLighting.ts` (new): environment and fog.
- `flagOrbit.ts` (new), `useMapOverview.ts`: every map with an encounter flag opens in front of it, looking away from the middle of the map. The others still open on the overview.
- `lighting.ts`, `MapSandboxModel`: the sun's color and intensity, and a shadow map fitted to what the sun sees of the map.
- `mapInstance.ts`: standard plants disappear when the camera is inside them, where the ported ones fade.
- `materials/releaseImage.ts` (new): frees each decoded texture once the GPU has it.

### Shared code

- `packages/core/src/streams/dds.ts`: reads cubemaps.
- `core/blitz/pbrTextures.ts` (new): channel unpacking, now shared with the tank exporter.
- `three/patchShader.ts` (new): shader patching, moved out of the tank camouflages.
- `three/particles/emission.ts` (new): when layers spawn, ported from `ParticleEffectSystem::UpdateEffect`: their start and end, loops with pauses, and the effect's restarts. `script.ts` also reads how often an action plays an effect and when it stops it. Before, every layer spawned forever, so bursts of 0.1 s never ended: Normandy had about 140,000 particles at once, against 330 to 1,700 now. Tanks share this.
- `packages/scripts/src/renderMapCovers`: map covers use the same lighting, and their red border is drawn after the terrain, which used to cover it.
- `packages/website/src/media/maps/top-down/16.webp` (new): Sierra Picada's top-down image.

## Memory

PBR maps have far more textures than the others. Sizes are worked out from the exported models, with every texture uploaded:

| Map          | Decoded images | On the GPU, with mipmaps |
| ------------ | -------------- | ------------------------ |
| Desert Sands | 725 MB         | 965 MB                   |
| Lagoon       | 652 MB         | 867 MB                   |
| Falls Creek  | 216 MB         | 288 MB                   |
| Rockfield    | 145 MB         | 193 MB                   |

The browser used to keep both. Now `releaseImage.ts` drops the decoded copy after the upload, so a lost WebGL context can't be restored without loading the map again. Only the PBR landscapes' tiles stay compressed on the GPU.

## Performance

Measured on Desert Sands' first view, on Intel UHD Graphics (Tiger Lake GT1), at 2560 pixels wide. The second canvas was 6% shorter.

|             | Before  | After   |
| ----------- | ------- | ------- |
| Frame rate  | 33 fps  | 45 fps  |
| PBR terrain | 17.5 ms | 10.7 ms |
| Objects     | 5.5 ms  | 5.6 ms  |
| Trees       | 2 ms    | 1.6 ms  |

- The terrain read 3 textures for each of its 4 tiles at every pixel. It now reads the color and height of all 4, and the rest only for tiles whose weight isn't 0. On average 1.2 to 1.5 of them show, so 12 reads became about 6.7.
- The game keeps every weight above 0.0001, which nobody can see. That minimum is gone.
- The tiles' normals aren't packed together with roughness and occlusion, because compressing four unrelated values in one texture doubled the normals' error.
- Only the tanks cast live shadows, yet every pixel looked them up. `shadowReach.ts` (new) works out where those shadows can fall, and only objects and terrain patches there set `receiveShadow`. That saves about 1.45 ms: 0.86 on the terrain, 0.42 on objects and 0.17 on trees.
- The game stores some trees' triangles 8 times, once per direction to look from, each sorted for it, and draws only one of those. We drew all 8 on top of each other. The exporter now keeps the first, which makes Desert Sands' trees about 6 times cheaper: 0.89 to 0.15 ms up close and 1.77 to 0.28 ms from farther out. The game's choice of direction isn't ported. It only matters to the few trees that blend, on Middleburg and Lagoon.
- Drawing objects nearest first was tried and dropped. It took their overlap from 1.48 to 1.37 layers up close, raised it from 1.23 to 1.28 from farther out, and made no measurable gain.
- Reading tiles with 16x anisotropic filtering is most of the terrain's remaining time, about 6.8 ms. The sun, sky and shadows together were 1.1 ms of it.
- Anything that redraws every frame, even a 64x64 canvas, got about 56 fps in Brave on this computer, against 60 for a still page. The older maps are already close to that.
- With their textures shrunk to almost nothing, objects and trees together got only 1.2 ms faster, so that is the most that compressing them could gain. In samples, KTX2 files were 2 to 3 times the size of the WebP ones.

- Particle layers only draw while something in them is alive and on the screen. All of Normandy now takes 174 to 219 draw calls. Its 439 particle layers used to take one each.

### Particles

These follow the engine's `ParticleEffectSystem` and `ActionComponent`, for every map and for Tankopedia's effects:

- Particles are stepped on the CPU, with the game's forces, wind, turbulence, drag, sprite sheets, alpha erosion and stretched quads. The length of the emission vector scales their speed.
- Map effects were turned from the game's axes to glTF's twice, so up was sideways.
- `act.delayVariation`: a random delay picked each time the map is opened. Normandy's flak has up to 6 seconds of it, and its artillery up to 30.
- `pe.attachementToJoint`: the effect follows a joint of its parent's skeleton, and its own transform is from there. That is how the fire on Normandy's plane flies in with it.
- `pe.inheritScale`: without it, effects ignore the scale of what they're on.

### Against xkdkw.com

Measured on December 28, 2026, on the same Intel GPU in Brave, both at 2133x990 with the camera moving. The views are similar, not identical, and ours came from the dev server. GPU time is the median.

|                       | GPU, theirs | GPU, ours | Frame rate, theirs | Frame rate, ours | Draw calls, theirs | Draw calls, ours |
| --------------------- | ----------- | --------- | ------------------ | ---------------- | ------------------ | ---------------- |
| Alpenstadt, whole map | 26.7 ms     | 7.4 ms    | 34 fps             | 76 fps           | 149                | 113              |
| Alpenstadt, close     | 18.5 ms     | 6.1 ms    | 46 fps             | 58 fps           | 116                | 91               |
| Castilla, whole map   | 24.5 ms     | 12.1 ms   | 37 fps             | 57 fps           | 155                | 101              |
| Castilla, close       | 20.5 ms     | 13.9 ms   | 45 fps             | 52 fps           | 122                | 85               |

- Their files are smaller: 19.5 against 44.3 MB for Alpenstadt, 46.2 against 72.5 MB for Castilla.
- Castilla sometimes takes 45 ms or more for a frame, about 1 in 8 at worst, which theirs doesn't. The GPU and our code aren't slower in those frames. The cause isn't known.

## Assumptions

- The PBR landscape's `pbrAlbedoRoughnessMap` color is read as linear, not sRGB, because that comes closer to the colors of the old landscape texture.
- Materials without roughness are fully rough.
- three.js multiplies one occlusion map, the game two. The one baked for the place wins.
- The spotty shadows under Middleburg's cars are in the game's baked sunlight, which has about 0.3 m to a pixel. The game likely covers them with live shadows up close.
- `FogExp2` thickens along a slightly different curve than the game's fog at the same density.

## Not done yet

- `EMISSIVE_ALBEDO`.
- Reflections: more at an angle, the sun's highlight, being darkened by the lightmap, and materials that are still ported.
- The spherical harmonics of `SphericalLit` objects that aren't trees. They show their texture fully lit.
- `pbrVertexAOBrightnessContrast` of the PBR trees, which only darkens the light of the sky.
- Particle values that change over the effect's time (a few layers on maps 2, 16 and 42), `superEmitter` and `particlesStripe` layers, and effects their script starts more than once.
- Particle plane collision, force shapes, alpha remap, flow, noise, masks, soft particles, shockwaves, and random delays of actions that set off others.
- Fog limit, atmosphere and halfspace.
- `environmentRotation`, which the game only applies at ultra quality.
- Covers and top-down images of the older maps still show the old look until they are rendered again. Every top-down image also has the stretched terrain.
