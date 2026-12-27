// A recreation of the engine's sprite descriptor (Sprite::InitFromFile): the
// `.txt` beside an atlas, or the `extr` chunk of a standalone `.packed.webp`,
// whose single texture is the file itself and goes unnamed.
//
// Frames are packed with their transparent edges trimmed off; the offset puts
// each one back on the sprite's full canvas, which is what the game lays out.
export interface SpriteDescriptor {
  textures: string[];
  width: number;
  height: number;
  frames: SpriteFrame[];
}

export interface SpriteFrame {
  x: number;
  y: number;
  width: number;
  height: number;
  offsetX: number;
  offsetY: number;
  texture: number;
  name?: string;
}

export function parseSpriteDescriptor(text: string) {
  const lines = text.replace(/\0/g, "").split(/\r?\n/);
  let line = 0;

  const textureCount = Number(lines[line++]);
  const textures = lines.slice(line, line + textureCount);

  line += textureCount;

  const [width, height] = lines[line++].trim().split(/\s+/).map(Number);
  const frameCount = Number(lines[line++]);
  const frames: SpriteFrame[] = [];

  for (const frameLine of lines.slice(line, line + frameCount)) {
    const [x, y, frameWidth, frameHeight, offsetX, offsetY, texture, name] =
      frameLine.trim().split(/\s+/);

    frames.push({
      x: Number(x),
      y: Number(y),
      width: Number(frameWidth),
      height: Number(frameHeight),
      offsetX: Number(offsetX),
      offsetY: Number(offsetY),
      texture: Number(texture),
      name,
    });
  }

  return { textures, width, height, frames } satisfies SpriteDescriptor;
}
