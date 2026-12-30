import type { MapsYaml } from "@blitzkit/core";
import { mkdir, writeFile } from "fs/promises";
import puppeteer from "puppeteer";
import sharp from "sharp";
import {
  MAP_COVER_OVERRIDES,
  MAP_COVER_QUALITY,
  MAP_COVER_SUPERSAMPLING,
  MAP_COVER_VIEWS,
  MAP_COVERS_DIRECTORY,
  MapCoverKind,
  MapCoverProjection,
  type MapCoverCamera,
} from "../../../website/src/config/mapCovers";
import { mapModelBinary } from "../../../website/src/core/maps/exporter";
import { vfs } from "../vfs/vfs";
import type { MapCoverOptions } from "./page";

// Software GL gives the same picture on every machine, which matters for CI
const SOFTWARE_GL_ARGUMENTS = [
  "--use-gl=angle",
  "--use-angle=swiftshader",
  "--enable-unsafe-swiftshader",
  "--ignore-gpu-blocklist",
];
const PROTOCOL_TIMEOUT = 10 * 60 * 1000;

const argumentList = process.argv.slice(2);
const gpu = argumentList.includes("--gpu");
const selectors = argumentList.filter((argument) => !argument.startsWith("--"));

function option(name: string) {
  return argumentList
    .find((argument) => argument.startsWith(`--${name}=`))
    ?.slice(name.length + 3);
}

const outputDirectory = option("output") ?? MAP_COVERS_DIRECTORY;
const transparent = argumentList.includes("--transparent");
const cameraOption = option("camera");
const cliCamera =
  cameraOption === undefined
    ? undefined
    : (JSON.parse(cameraOption) as MapCoverCamera);
const viewOption = option("view");
const kinds = Object.values(MapCoverKind).filter(
  (kind) => viewOption === undefined || kind === viewOption,
);

if (kinds.length === 0) {
  throw new Error(`Unknown view ${viewOption}`);
}

const { maps } = await vfs.yaml<MapsYaml>("Data/maps.yaml");
const folderIds = new Map<string, number>();

for (const key in maps) {
  const map = maps[key];
  const folder = map.localName.split("/")[0];

  folderIds.set(folder, Math.min(folderIds.get(folder) ?? Infinity, map.id));
}

const targets = Object.entries(maps)
  .filter(([key, map]) => {
    const folder = map.localName.split("/")[0];

    if (folderIds.get(folder) !== map.id) {
      return false;
    }

    return (
      selectors.length === 0 ||
      selectors.includes(key) ||
      selectors.includes(`${map.id}`)
    );
  })
  .sort(([, a], [, b]) => a.id - b.id);

if (targets.length === 0) {
  throw new Error(`No map matches ${selectors.join(", ")}`);
}

const page = await Bun.build({
  entrypoints: ["src/renderMapCovers/page/index.ts"],
  target: "browser",
});

if (!page.success) {
  throw new AggregateError(page.logs, "Failed to bundle the cover page");
}

const html = await Bun.file("src/renderMapCovers/page/index.html").text();
const script = await page.outputs[0].text();
const models = new Map<number, Uint8Array>();

const server = Bun.serve({
  port: 0,
  async fetch(request) {
    const { pathname } = new URL(request.url);

    if (pathname === "/") {
      return new Response(html, { headers: { "Content-Type": "text/html" } });
    }

    if (pathname === "/cover.js") {
      return new Response(script, {
        headers: { "Content-Type": "text/javascript" },
      });
    }

    const [, transcoderFile] =
      pathname.match(/^\/basis\/(basis_transcoder\.(?:js|wasm))$/) ?? [];

    if (transcoderFile !== undefined) {
      const url = import.meta.resolve(
        `three/addons/libs/basis/${transcoderFile}`,
      );

      return new Response(Bun.file(Bun.fileURLToPath(url)));
    }

    const [, id] = pathname.match(/^\/model\/(\d+)\.glb$/) ?? [];

    if (id !== undefined && models.has(Number(id))) {
      return new Response(models.get(Number(id)));
    }

    return new Response("Not found", { status: 404 });
  },
});

const browser = await puppeteer.launch({
  headless: true,
  protocolTimeout: PROTOCOL_TIMEOUT,
  args: gpu ? [] : SOFTWARE_GL_ARGUMENTS,
});

for (const kind of kinds) {
  await mkdir(`${outputDirectory}/${kind}`, { recursive: true });
}

for (const [key, map] of targets) {
  console.log(`${map.id} ${key}: exporting`);

  models.set(map.id, await mapModelBinary(map.id));

  for (const kind of kinds) {
    const view = MAP_COVER_VIEWS.get(kind)!;
    const started = performance.now();
    const errors: Error[] = [];
    const renderWidth = Math.round(view.width * MAP_COVER_SUPERSAMPLING);
    const renderHeight = Math.round(view.height * MAP_COVER_SUPERSAMPLING);
    const tab = await browser.newPage();

    tab.on("pageerror", (error) => errors.push(error as Error));
    tab.on("console", (message) => {
      if (argumentList.includes("--verbose")) {
        console.log(`  [page] ${message.text()}`);
      }
    });

    await tab.setViewport({ width: renderWidth, height: renderHeight });
    await tab.goto(`${server.url}`);

    const options = {
      ...view,
      width: renderWidth,
      height: renderHeight,
      url: `/model/${map.id}.glb`,
      transparent,
      camera:
        view.projection === MapCoverProjection.Perspective
          ? { ...MAP_COVER_OVERRIDES.get(map.id), ...cliCamera }
          : undefined,
    } satisfies MapCoverOptions;

    console.log(`${map.id} ${key}: rendering ${kind}`);

    await tab.evaluate(
      (evaluated) => window.renderMapCover(evaluated),
      options,
    );

    if (errors.length > 0) {
      throw new AggregateError(errors, `${key} ${kind} failed to render`);
    }

    const canvas = (await tab.$("canvas"))!;
    const screenshot = await canvas.screenshot({
      type: "png",
      omitBackground: transparent,
    });
    const cover = await sharp(screenshot)
      .resize(view.width, view.height)
      .webp({ quality: MAP_COVER_QUALITY })
      .toBuffer();

    await writeFile(`${outputDirectory}/${kind}/${map.id}.webp`, cover);
    await tab.close();

    const seconds = ((performance.now() - started) / 1000).toFixed(1);

    console.log(
      `${map.id} ${key}: ${kind} ${(cover.length / 1024).toFixed(0)} kB in ${seconds}s`,
    );
  }

  models.delete(map.id);
}

await browser.close();
await server.stop();
