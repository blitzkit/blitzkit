import { DdsReadStream } from "@blitzkit/core";
import sharp from "sharp";
import {
  MAP_ENVIRONMENT_HEIGHT,
  MAP_ENVIRONMENT_WIDTH,
} from "../../../config/maps";
import { vfs } from "../../blitzkit/vfs";
import type { MapContext } from "./context";

interface CubeFace {
  data: Buffer;
  width: number;
  height: number;
}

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
export function equirectangular(faces: CubeFace[]) {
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

export async function readCubemap({ directory }: MapContext, path: string) {
  const ddsPath = path.replace(/\.tex$/, ".dx11.dds");
  const file = await vfs.file(`Data/3d/${directory}/${ddsPath}`);

  return new DdsReadStream(file.buffer as ArrayBuffer).cubemap();
}

export function equirectangularImage(pixels: Buffer) {
  return sharp(pixels, {
    raw: {
      width: MAP_ENVIRONMENT_WIDTH,
      height: MAP_ENVIRONMENT_HEIGHT,
      channels: 3,
    },
  });
}
