import type {
  Accessor,
  Buffer,
  Document,
  TypedArray,
} from "@gltf-transform/core";

// only the armor views batch animated primitives, and usePlateItems puts them
// last so the rest don't need these
const SKIN_ATTRIBUTES = new Set(["JOINTS_0", "WEIGHTS_0"]);

/**
 * The website batches primitives into BatchedMeshes, which need every
 * primitive in them to have the same attributes. Batches cross materials (the
 * armor view batches wheels with tracks), so a primitive missing an attribute
 * any other in the document has (say TEXCOORD_1) gets it zero-filled, which is
 * what the shader read for the missing attribute anyway.
 */
export function polyfillAttributes(document: Document, buffer: Buffer) {
  const primitives = document
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives());
  const references = new Map<string, Accessor>();

  for (const primitive of primitives) {
    for (const name of primitive.listSemantics()) {
      if (!references.has(name) && !SKIN_ATTRIBUTES.has(name)) {
        references.set(name, primitive.getAttribute(name)!);
      }
    }
  }

  for (const primitive of primitives) {
    const count = primitive.getAttribute("POSITION")!.getCount();

    for (const [name, reference] of references) {
      if (primitive.getAttribute(name) !== null) continue;

      const Array = reference.getArray()!.constructor as new (
        length: number,
      ) => TypedArray;

      primitive.setAttribute(
        name,
        document
          .createAccessor(name)
          .setType(reference.getType())
          .setNormalized(reference.getNormalized())
          .setArray(new Array(count * reference.getElementSize()))
          .setBuffer(buffer),
      );
    }
  }
}
