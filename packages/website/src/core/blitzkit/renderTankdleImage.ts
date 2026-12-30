import { TankdleClueResult } from "./tankdleClue";

const WIDTH = 1080;
const PADDING = 90;
const SQUARE = 84;
const GAP = 14;
const RADIUS = 14;
const ICON_WIDTH = 600;
const ICON_HEIGHT = 260;
const MAX_TEXT_WIDTH = WIDTH - 2 * PADDING;

export interface TankdleImageOptions {
  // where the theme's colors and font are read from
  element: HTMLElement;
  icon: string;
  heading: string;
  win: boolean;
  subheading?: string;
  matrix: TankdleClueResult[][];
  rows: number;
  columns: number;
  footer: string[];
}

function resolveColor(element: HTMLElement, variable: string) {
  const probe = document.createElement("span");

  probe.style.color = `var(${variable})`;
  element.append(probe);

  const color = getComputedStyle(probe).color;

  probe.remove();

  return color;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();

    // the asset host allows cross-origin use, which keeps the canvas exportable
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Failed to load ${src}`));
    image.src = src;
  });
}

// shrinks the text until it fits
function fitText(
  context: CanvasRenderingContext2D,
  text: string,
  size: number,
  weight: number,
  font: string,
) {
  let fitted = size;

  do {
    context.font = `${weight} ${fitted}px ${font}`;
    fitted -= 2;
  } while (context.measureText(text).width > MAX_TEXT_WIDTH && fitted > 12);
}

// the result screen as a picture, drawn on the player's machine
export async function renderTankdleImage({
  element,
  icon,
  heading,
  win,
  subheading,
  matrix,
  rows,
  columns,
  footer,
}: TankdleImageOptions) {
  await document.fonts.ready;

  const font = getComputedStyle(element).fontFamily;
  const color = (variable: string) => resolveColor(element, variable);
  const image = await loadImage(icon);

  const gridWidth = columns * SQUARE + (columns - 1) * GAP;
  const gridHeight = rows * SQUARE + (rows - 1) * GAP;
  const headingHeight = 64;
  const subheadingHeight = subheading === undefined ? 0 : 56;
  const footerHeight = footer.length * 44;
  const height =
    PADDING +
    ICON_HEIGHT +
    48 +
    headingHeight +
    subheadingHeight +
    56 +
    gridHeight +
    64 +
    footerHeight +
    PADDING;

  const canvas = document.createElement("canvas");

  canvas.width = WIDTH;
  canvas.height = height;

  const context = canvas.getContext("2d")!;
  const center = WIDTH / 2;
  let y = PADDING;

  context.fillStyle = color("--gray-1");
  context.fillRect(0, 0, WIDTH, height);

  const scale = Math.min(ICON_WIDTH / image.width, ICON_HEIGHT / image.height);
  const iconWidth = image.width * scale;
  const iconHeight = image.height * scale;

  context.drawImage(
    image,
    center - iconWidth / 2,
    y + (ICON_HEIGHT - iconHeight) / 2,
    iconWidth,
    iconHeight,
  );
  y += ICON_HEIGHT + 48;

  context.textAlign = "center";
  context.textBaseline = "middle";

  fitText(context, heading, 52, 700, font);
  context.fillStyle = color(win ? "--green-11" : "--gray-12");
  context.fillText(heading, center, y + headingHeight / 2);
  y += headingHeight;

  if (subheading !== undefined) {
    fitText(context, subheading, 40, 400, font);
    context.fillStyle = color("--gray-12");
    context.fillText(subheading, center, y + subheadingHeight / 2);
    y += subheadingHeight;
  }

  y += 56;

  const fills = {
    [TankdleClueResult.Correct]: color("--green-9"),
    [TankdleClueResult.Incorrect]: color("--red-9"),
    [TankdleClueResult.Higher]: color("--amber-9"),
    [TankdleClueResult.Lower]: color("--amber-9"),
  };
  const empty = color("--gray-a4");
  const left = center - gridWidth / 2;

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const result = matrix[row]?.[column];

      context.fillStyle = result === undefined ? empty : fills[result];
      context.beginPath();
      context.roundRect(
        left + column * (SQUARE + GAP),
        y + row * (SQUARE + GAP),
        SQUARE,
        SQUARE,
        RADIUS,
      );
      context.fill();
    }
  }

  y += gridHeight + 64;

  footer.forEach((line, index) => {
    context.font = `${index === 0 ? 600 : 400} ${index === 0 ? 34 : 28}px ${font}`;
    context.fillStyle = color(index === 0 ? "--gray-12" : "--gray-11");
    context.fillText(line, center, y + index * 44 + 22);
  });

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null)
        reject(new Error("Failed to render the Tankdle image"));
      else resolve(blob);
    }, "image/png");
  });
}
