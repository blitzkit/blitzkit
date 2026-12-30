import { VertexAttribute, type ScgReadStream } from "@blitzkit/core";
import { Primitive, type GLTF, type Skin } from "@gltf-transform/core";
import { chunk, times } from "lodash-es";
import { Vector3 } from "three";
import {
  vertexAttributeGLTFName,
  vertexAttributeGltfVectorSizes,
} from "../../blitzkit/sc2Components";
import type { MapMaterialExtras } from "../extras";
import { createAccessor, type MapContext } from "./context";
import { readFloats, type ResolvedMaterial } from "./materials";
import {
  treeColors,
  treeFronts,
  treeNormals,
  triangleNormal,
} from "./treeGeometry";

export type PolygonGroup = NonNullable<
  ReturnType<ReturnType<ScgReadStream["scg"]>["get"]>
>;

const PRIMITIVE_MODES: Record<number, GLTF.MeshPrimitiveMode> = {
  1: Primitive.Mode.TRIANGLES,
  2: Primitive.Mode.TRIANGLE_STRIP,
  10: Primitive.Mode.LINES,
};

const CUSTOM_ATTRIBUTE_NAMES: Partial<Record<VertexAttribute, string>> = {
  [VertexAttribute.PIVOT4]: "_PIVOT",
  [VertexAttribute.FLEXIBILITY]: "_FLEXIBILITY",
  [VertexAttribute.ANGLE_SIN_COS]: "_ANGLE_SIN_COS",
};

export function primitiveMode(polygonGroup: PolygonGroup) {
  return (
    PRIMITIVE_MODES[polygonGroup.primitiveType] ?? Primitive.Mode.TRIANGLES
  );
}

export function readAttributes(polygonGroup: PolygonGroup) {
  const attributes = new Map<VertexAttribute, number[][]>();

  polygonGroup.vertices.forEach((vertex) => {
    vertex.forEach(({ attribute, value }) => {
      if (!attributes.has(attribute)) attributes.set(attribute, []);
      attributes.get(attribute)!.push(value);
    });
  });

  return attributes;
}

// Only trees, bushes and water lack them
export function hasNormals({ vertices }: PolygonGroup) {
  return vertices[0].some(
    ({ attribute }) => attribute === VertexAttribute.NORMAL,
  );
}

// Three flips the normals of double-sided triangles seen from behind, so those
// the game winds backwards would be lit from the wrong side
function windAlongNormals(
  indices: number[],
  positions: number[][],
  normals: number[][],
) {
  return chunk(indices, 3).flatMap((triangle) => {
    const normal = new Vector3();

    for (const index of triangle) {
      normal.add(new Vector3(...normals[index]));
    }

    return triangleNormal(triangle, positions).dot(normal) < 0
      ? triangle.toReversed()
      : triangle;
  });
}

function skinPrimitive(
  context: MapContext,
  primitive: Primitive,
  attributes: Map<VertexAttribute, number[][]>,
  jointIndices: number[][],
  targetsData: ArrayBuffer | undefined,
) {
  const targets = new Uint32Array(new Uint8Array(targetsData!).slice().buffer);
  const weights =
    attributes.get(VertexAttribute.JOINTWEIGHT) ?? jointIndices.map(() => [1]);

  primitive
    .setAttribute(
      "JOINTS_0",
      createAccessor(
        context,
        "VEC4",
        new Uint16Array(
          jointIndices.flatMap((indices) =>
            times(4, (index) =>
              index < indices.length ? (targets[indices[index]] ?? 0) : 0,
            ),
          ),
        ),
      ),
    )
    .setAttribute(
      "WEIGHTS_0",
      createAccessor(
        context,
        "VEC4",
        new Float32Array(
          weights.flatMap((vertexWeights) =>
            times(4, (index) => vertexWeights[index] ?? 0),
          ),
        ),
      ),
    );
}

export function createBatchPrimitive(
  context: MapContext,
  polygonGroup: PolygonGroup,
  { material, effective }: ResolvedMaterial,
  renderObject: Record<string, any>,
  batchIndex: number,
  skin: Skin | undefined,
) {
  const extras = material.getExtras() as unknown as MapMaterialExtras;
  const { uvOffset, uvScale, pbrUvOffset, pbrUvScale } = effective.properties;
  const [offsetU, offsetV] = readFloats(
    extras.pbr ? pbrUvOffset : uvOffset,
    2,
  ) ?? [0, 0];
  const [scaleU, scaleV] = readFloats(extras.pbr ? pbrUvScale : uvScale, 2) ?? [
    1, 1,
  ];
  const attributes = readAttributes(polygonGroup);
  const mode = primitiveMode(polygonGroup);
  const pivots = attributes.get(VertexAttribute.PIVOT4);
  const tree = extras.kind === "speedTree";
  let indices = polygonGroup.indices;

  if (tree) {
    // Ports SpeedTreeObject's sorted polygon groups. They hold every triangle once
    // per direction to look from, ordered for it, and only one of those is drawn.
    // TODO: port SelectDirectionIndex, whose order matters to the few that blend
    indices = indices.slice(0, polygonGroup.primitiveCount * 3);

    const isFoliage =
      material.getAlphaMode() !== "OPAQUE" ||
      (pivots !== undefined && pivots.some((pivot) => pivot[3] !== 0));

    attributes.set(
      VertexAttribute.NORMAL,
      treeNormals(indices, attributes, effective, isFoliage),
    );
  }

  if (
    extras.standard &&
    !extras.unlit &&
    mode === Primitive.Mode.TRIANGLES &&
    material.getDoubleSided()
  ) {
    const normals = attributes.get(VertexAttribute.NORMAL)!;

    indices = windAlongNormals(
      indices,
      attributes.get(VertexAttribute.VERTEX)!,
      tree ? treeFronts(normals, pivots) : normals,
    );
  }

  const primitive = context.document
    .createPrimitive()
    .setMode(mode)
    .setIndices(createAccessor(context, "SCALAR", new Uint16Array(indices)))
    .setMaterial(material);

  if (
    extras.lightmap &&
    !extras.decal &&
    (extras.pbr || extras.lightmapTransform) &&
    attributes.has(VertexAttribute.TEXCOORD1)
  ) {
    attributes.set(
      VertexAttribute.TEXCOORD1,
      attributes
        .get(VertexAttribute.TEXCOORD1)!
        .map(([u, v]) => [u * scaleU + offsetU, v * scaleV + offsetV]),
    );
  }

  // TODO: port pbrVertexAOBrightnessContrast of the PBR ones, which only darkens
  // the light of the sky
  if (
    tree &&
    !extras.pbr &&
    !extras.unlit &&
    attributes.has(VertexAttribute.COLOR)
  ) {
    const colors = treeColors(
      attributes.get(VertexAttribute.COLOR)!,
      effective,
    );

    primitive.setAttribute(
      "COLOR_0",
      createAccessor(context, "VEC3", new Float32Array(colors.flat())),
    );
  }

  if (extras.detailPaint !== undefined) {
    primitive.setAttribute(
      "COLOR_0",
      createAccessor(
        context,
        "VEC4",
        new Float32Array(attributes.get(VertexAttribute.COLOR)!.flat()),
      ),
    );
  }

  if (extras.kind === "water" && attributes.has(VertexAttribute.TANGENT)) {
    primitive.setAttribute(
      "_TANGENT",
      createAccessor(
        context,
        "VEC3",
        new Float32Array(
          attributes
            .get(VertexAttribute.TANGENT)!
            .flatMap((tangent) => tangent.slice(0, 3)),
        ),
        "_TANGENT",
      ),
    );
  }

  attributes.forEach((value, attribute) => {
    const name =
      CUSTOM_ATTRIBUTE_NAMES[attribute] ?? vertexAttributeGLTFName[attribute];

    if (name === undefined || primitive.getAttribute(name) !== null) return;

    const vertexSize = vertexAttributeGltfVectorSizes[attribute];

    primitive.setAttribute(
      name,
      createAccessor(
        context,
        vertexSize === 1 ? "SCALAR" : `VEC${vertexSize}`,
        new Float32Array(value.flat()),
        name,
      ),
    );
  });

  if (primitive.getAttribute("POSITION") === null) return undefined;

  const jointIndices =
    attributes.get(VertexAttribute.JOINTINDEX) ??
    attributes.get(VertexAttribute.HARD_JOINTINDEX);
  if (skin && jointIndices) {
    skinPrimitive(
      context,
      primitive,
      attributes,
      jointIndices,
      renderObject[`skinnedObject.batch${batchIndex}.targetsData`],
    );
  }

  return { primitive, skinned: !!skin && !!jointIndices };
}
