import type { Document } from "@gltf-transform/core";
import { Color } from "three";
import {
  LUMINANCE_COEFFICIENTS,
  MAP_ENVIRONMENT_HEIGHT,
  MAP_ENVIRONMENT_WIDTH,
} from "../../../config/maps";
import type { MapMaterialExtras, MapSceneExtras, MapSun } from "../extras";
import { addExtras, type MapContext } from "./context";
import { equirectangular, equirectangularImage, readCubemap } from "./cubemap";
import { findSceneComponent } from "./sceneComponents";
import { losslessTexture, setTextureSlot } from "./textures";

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
    const { kind, pbr, unlit } =
      material.getExtras() as unknown as MapMaterialExtras;

    if (kind !== "speedTree" || pbr || unlit) continue;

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

  const cubemap = await readCubemap(context, ibl["ibl.specular"]);
  const pixels = equirectangular(cubemap);
  const environment = await losslessTexture(
    context,
    "environment",
    equirectangularImage(pixels),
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
