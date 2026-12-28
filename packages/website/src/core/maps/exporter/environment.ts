import { DdsReadStream } from "@blitzkit/core";
import type { Document } from "@gltf-transform/core";
import sharp from "sharp";
import { Color } from "three";
import {
  LUMINANCE_COEFFICIENTS,
  MAP_ENVIRONMENT_HEIGHT,
  MAP_ENVIRONMENT_WIDTH,
} from "../../../config/maps";
import { vfs } from "../../blitzkit/vfs";
import type { MapMaterialExtras, MapSceneExtras, MapSun } from "../extras";
import { addExtras, type MapContext } from "./context";
import { findSceneComponent } from "./sceneComponents";
import { losslessTexture, setTextureSlot } from "./textures";

type CubeFace = ReturnType<DdsReadStream["decodeBlocks"]>;

// The texel of a cubemap in a direction, by D3D's face selection rules
function sampleCube(faces: CubeFace[], x: number, y: number, z: number) {
  const absoluteX = Math.abs(x);
  const absoluteY = Math.abs(y);
  const absoluteZ = Math.abs(z);

  let face = 0;
  let major = 0;
  let s = 0;
  let t = 0;

  if (absoluteX >= absoluteY && absoluteX >= absoluteZ) {
    face = x > 0 ? 0 : 1;
    major = absoluteX;
    s = x > 0 ? -z : z;
    t = -y;
  } else if (absoluteY >= absoluteZ) {
    face = y > 0 ? 2 : 3;
    major = absoluteY;
    s = x;
    t = y > 0 ? z : -z;
  } else {
    face = z > 0 ? 4 : 5;
    major = absoluteZ;
    s = z > 0 ? x : -x;
    t = -y;
  }

  const { data, width, height } = faces[face];
  const column = Math.min(width - 1, Math.floor(((s / major + 1) / 2) * width));
  const row = Math.min(height - 1, Math.floor(((t / major + 1) / 2) * height));
  const offset = (row * width + column) * 4;

  return data.subarray(offset, offset + 3);
}

// Lays the game's cubemap out the way three reads equirectangular textures. The
// first row is the bottom, since glTF textures aren't flipped.
function equirectangular(faces: CubeFace[]) {
  const width = MAP_ENVIRONMENT_WIDTH;
  const height = MAP_ENVIRONMENT_HEIGHT;
  const pixels = Buffer.alloc(width * height * 3);

  for (let row = 0; row < height; row++) {
    const latitude = ((row + 0.5) / height - 0.5) * Math.PI;
    const up = Math.sin(latitude);
    const radius = Math.cos(latitude);

    for (let column = 0; column < width; column++) {
      const longitude = ((column + 0.5) / width - 0.5) * 2 * Math.PI;
      const x = Math.cos(longitude) * radius;
      const z = Math.sin(longitude) * radius;
      // The game's z axis points up
      const texel = sampleCube(faces, x, -z, up);

      pixels.set(texel, (row * width + column) * 3);
    }
  }

  return pixels;
}

function luminance({ r, g, b }: Color) {
  const [red, green, blue] = LUMINANCE_COEFFICIENTS;

  return r * red + g * green + b * blue;
}

// How much of its color level ground shows under the sky alone
function skylight(pixels: Buffer) {
  const width = MAP_ENVIRONMENT_WIDTH;
  const height = MAP_ENVIRONMENT_HEIGHT;
  const color = new Color();
  let light = 0;
  let weights = 0;

  for (let row = height / 2; row < height; row++) {
    const latitude = ((row + 0.5) / height - 0.5) * Math.PI;
    const weight = Math.sin(latitude) * Math.cos(latitude);

    for (let column = 0; column < width; column++) {
      const offset = (row * width + column) * 3;

      color.setRGB(
        pixels[offset] / 255,
        pixels[offset + 1] / 255,
        pixels[offset + 2] / 255,
      );
      light += luminance(color) * weight;
      weights += weight;
    }
  }

  return light / weights;
}

// The textures of trees that aren't PBR already look like they do in sunlight, so
// what faces the sun has to show them as they are
function scaleTreeColors(document: Document, sun: MapSun, pixels: Buffer) {
  const [sunRed, sunGreen, sunBlue] = sun.color;
  const color = new Color(sunRed, sunGreen, sunBlue);
  const sunlight = (luminance(color) * sun.intensity) / Math.PI;
  const scale = 1 / (sunlight + skylight(pixels));

  for (const material of document.getRoot().listMaterials()) {
    const { kind, pbr } = material.getExtras() as unknown as MapMaterialExtras;

    if (kind !== "speedTree" || pbr) continue;

    const [red, green, blue, alpha] = material.getBaseColorFactor();

    material.setBaseColorFactor([
      red * scale,
      green * scale,
      blue * scale,
      alpha,
    ]);
  }
}

// Everything the game lights its PBR materials with, which every map has for its
// tanks
// TODO: port environmentRotation, which only ultra quality applies
export async function addStandardLighting(context: MapContext) {
  const { directory, document, sc2, scene } = context;
  const ibl = findSceneComponent(sc2, "IBLComponent")!;
  const { light } = findSceneComponent(sc2, "DirectionalLightComponent")!;

  const path = ibl["ibl.specular"].replace(/\.tex$/, ".dx11.dds");
  const file = await vfs.file(`Data/3d/${directory}/${path}`);
  const stream = new DdsReadStream(file.buffer as ArrayBuffer);
  const cubemap = stream.cubemap();
  const pixels = equirectangular(cubemap);
  const environment = await losslessTexture(
    context,
    "environment",
    sharp(pixels, {
      raw: {
        width: MAP_ENVIRONMENT_WIDTH,
        height: MAP_ENVIRONMENT_HEIGHT,
        channels: 3,
      },
    }),
  );

  const skies = document
    .getRoot()
    .listMaterials()
    .filter((material) => {
      const { kind } = material.getExtras() as unknown as MapMaterialExtras;

      return kind === "sky";
    });

  if (skies.length === 0) {
    throw new Error(`${directory} has no sky to hold its environment`);
  }

  for (const sky of skies) {
    setTextureSlot(document, sky, "environment", environment);
  }

  const sun = {
    color: [light["color.r"], light["color.g"], light["color.b"]],
    intensity: light.intensity,
  } satisfies MapSun;

  scaleTreeColors(document, sun, pixels);
  addExtras(scene, { sun } satisfies MapSceneExtras);
}
