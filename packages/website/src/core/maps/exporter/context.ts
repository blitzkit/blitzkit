import { Sc2ReadStream, ScgReadStream, type SC2 } from "@blitzkit/core";
import type {
  Accessor,
  Buffer,
  Document,
  Node,
  Scene,
  TypedArray,
} from "@gltf-transform/core";
import { vfs } from "../../blitzkit/vfs";

export type DataNode = Record<string, any>;

// What scene files are exported into
export interface MapExportTarget {
  document: Document;
  scene: Scene;
  buffer: Buffer;
}

export interface MapContext extends MapExportTarget {
  directory: string;
  sc2: SC2;
  scg: ReturnType<ScgReadStream["scg"]>;
  dataNodes: DataNode[];
}

export async function readMapContext(
  scenePath: string,
  { document, scene, buffer }: MapExportTarget,
) {
  const sc2File = await vfs.file(`Data/3d/${scenePath}.sc2`);
  const scgFile = await vfs.file(`Data/3d/${scenePath}.scg`);

  const sc2 = new Sc2ReadStream(sc2File.buffer as ArrayBuffer).sc2();
  const scg = new ScgReadStream(scgFile.buffer as ArrayBuffer).scg();

  return {
    directory: scenePath.slice(0, scenePath.lastIndexOf("/")),
    sc2,
    scg,
    document,
    scene,
    buffer,
    dataNodes: sc2["#dataNodes"] as DataNode[],
  } satisfies MapContext;
}

export function createAccessor(
  { document, buffer }: MapContext,
  type: ReturnType<Accessor["getType"]>,
  array: TypedArray,
  name?: string,
) {
  return document
    .createAccessor(name)
    .setType(type)
    .setArray(array)
    .setBuffer(buffer);
}

export function addExtras(property: Node | Scene, extras: object) {
  property.setExtras({ ...property.getExtras(), ...extras });

  return property;
}
