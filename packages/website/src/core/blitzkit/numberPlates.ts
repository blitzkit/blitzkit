import type { NumberPlateAtlasYaml } from "@blitzkit/core";
import { sortBy } from "lodash-es";
import {
  BufferAttribute,
  Mesh,
  type InterleavedBufferAttribute,
  type Object3D,
  type Vector2Tuple,
} from "three";

const NUMBER_PLATE_ROOT = /^(.+?)_number_([0-9]+?)$/;
const NUMBER_PLATE_SYMBOL = /^(.+?)_number_([0-9]+?)_([0-9]+?)$/;
// what a symbol missing from the atlas shows
const IDENTITY_UV_OFFSET_SCALE: UvOffsetScale = {
  offset: [0, 0],
  scale: [1, 1],
};

export interface UvOffsetScale {
  offset: Vector2Tuple;
  scale: Vector2Tuple;
}

export type NumberPlateAtlas = Record<string, UvOffsetScale>;

export interface NumberPlateSymbolIndices {
  plate: number;
  symbol: number;
}

// a plate node's extras; its symbols' nodes carry `numberPlateSymbol`
export interface NumberPlate {
  atlas: NumberPlateAtlas;
  previewPlateString: string;
  forcePreviewPlateString: boolean;
}

type UvAttribute = BufferAttribute | InterleavedBufferAttribute;

const symbolUvs = new WeakMap<Mesh, UvAttribute>();

// TankEntitiesNames::GetNumberPlateIndex
export function numberPlateIndex(name: string) {
  const match = name.match(NUMBER_PLATE_ROOT);

  if (match === null) return undefined;

  return Number(match[2]);
}

// TankEntitiesNames::GetNumberPlateSymbolIndices
export function numberPlateSymbolIndices(name: string) {
  const match = name.match(NUMBER_PLATE_SYMBOL);

  if (match === null) return undefined;

  return {
    plate: Number(match[2]),
    symbol: Number(match[3]),
  } satisfies NumberPlateSymbolIndices;
}

// SNumberPlateAtlasesProvider::LoadConfig, for one atlas
export function numberPlateAtlas(yaml: NumberPlateAtlasYaml) {
  const atlas: NumberPlateAtlas = {};
  const overrides = yaml.SymbolUvScaleOverrides ?? {};

  for (const symbol in yaml.SymbolUvOffsets) {
    const offset = yaml.SymbolUvOffsets[symbol];
    const scale = symbol in overrides ? overrides[symbol] : yaml.SymbolUvScale;

    atlas[symbol] = { offset, scale };
  }

  return atlas;
}

/**
 * SCustomEntityUtils::ProcessNumberPlate: the string's end fills the plate's
 * last symbols, so a short string leaves the first ones empty and a long one
 * loses its start
 */
export function processNumberPlate(plate: Object3D, externalString: string) {
  const numberPlate = plate.userData.numberPlate as NumberPlate;
  const atlas = new Map(Object.entries(numberPlate.atlas));
  const plateString = numberPlate.forcePreviewPlateString
    ? numberPlate.previewPlateString
    : externalString;
  const symbols = sortBy(
    plate.children.filter(
      (child) => child.userData.numberPlateSymbol !== undefined,
    ),
    (child) => child.userData.numberPlateSymbol as number,
  );
  const shown = plateString.slice(
    Math.max(plateString.length - symbols.length, 0),
  );
  const first = symbols.length - shown.length;

  for (let index = 0; index < symbols.length; index++) {
    const symbol = symbols[index];

    symbol.visible = index >= first;

    if (index < first) continue;

    const uvOffsetScale =
      atlas.get(shown[index - first]) ?? IDENTITY_UV_OFFSET_SCALE;

    symbol.traverse((object) => {
      if (object instanceof Mesh) mapSymbolUvs(object, uvOffsetScale);
    });
  }
}

function mapSymbolUvs(mesh: Mesh, { offset, scale }: UvOffsetScale) {
  let source = symbolUvs.get(mesh);

  if (source === undefined) {
    source = mesh.geometry.getAttribute("uv");

    const array = new Float32Array(source.count * 2);
    const symbolUv = new BufferAttribute(array, 2);

    // symbols can share one geometry, and renderers miss writes to the
    // interleaved buffer it loads with, so each gets a plain one of its own
    mesh.geometry = mesh.geometry.clone();
    mesh.geometry.setAttribute("uv", symbolUv);
    symbolUvs.set(mesh, source);
  }

  const uv = mesh.geometry.getAttribute("uv");

  for (let index = 0; index < source.count; index++) {
    uv.setXY(
      index,
      source.getX(index) * scale[0] + offset[0],
      source.getY(index) * scale[1] + offset[1],
    );
  }

  uv.needsUpdate = true;
}
