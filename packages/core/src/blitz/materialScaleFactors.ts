import {
  bufferToBigInt,
  parseHierarchies,
  VertexAttribute,
  type Component,
  type Hierarchy,
  type PolygonGroup,
  type SC2,
  type ScgPolygonGroups,
} from "../streams";

// float32 machine epsilon, as the game compares against FLT_EPSILON
const EPSILON = 1.1920929e-7;

// what the game stores for a polygon group without a single usable triangle
export const INVALID_MATERIAL_SCALE_FACTOR = -100500;

// the game splits with C's modf, so the fraction keeps the sign
function isSameQuadScalar(a: number, b: number) {
  const integerA = Math.trunc(a);
  const integerB = Math.trunc(b);

  return (
    Math.abs(a - b) <= 1 &&
    (integerA === integerB || a - integerA === 0 || b - integerB === 0)
  );
}

function isSameQuad(a: number[], b: number[]) {
  return isSameQuadScalar(a[0], b[0]) && isSameQuadScalar(a[1], b[1]);
}

function attributeOf(polygonGroup: PolygonGroup, attribute: VertexAttribute) {
  return polygonGroup.vertices.map(
    (vertex) => vertex.find((entry) => entry.attribute === attribute)!.value,
  );
}

/**
 * TankFactoryUtils::CalculateScaleFactorFromPerimeter: how many model units
 * one unit of UV0 covers, so a camouflage tiles the same on every tank. The
 * game measures one polygon group, merged from these parts for HullSkeleton.
 */
export function calculateScaleFactorFromPerimeter(
  polygonGroups: PolygonGroup[],
) {
  let modelPerimeter = 0;
  let uvPerimeter = 0;

  for (const polygonGroup of polygonGroups) {
    const positions = attributeOf(polygonGroup, VertexAttribute.VERTEX);
    const uvs = attributeOf(polygonGroup, VertexAttribute.TEXCOORD0);
    const { indices } = polygonGroup;

    for (let index = 0; index + 2 < indices.length; index += 3) {
      const corners = [indices[index], indices[index + 1], indices[index + 2]];
      const p = corners.map((corner) => positions[corner]);
      const t = corners.map((corner) => uvs[corner]);

      if (t.some((uv) => Number.isNaN(uv[0]) || Number.isNaN(uv[1]))) {
        continue;
      }

      if (
        !isSameQuad(t[0], t[1]) ||
        !isSameQuad(t[1], t[2]) ||
        !isSameQuad(t[2], t[0])
      ) {
        continue;
      }

      const modelEdges = [
        Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1], p[0][2] - p[1][2]),
        Math.hypot(p[1][0] - p[2][0], p[1][1] - p[2][1], p[1][2] - p[2][2]),
        Math.hypot(p[2][0] - p[0][0], p[2][1] - p[0][1], p[2][2] - p[0][2]),
      ];
      const uvEdges = [
        Math.hypot(t[0][0] - t[1][0], t[0][1] - t[1][1]),
        Math.hypot(t[1][0] - t[2][0], t[1][1] - t[2][1]),
        Math.hypot(t[2][0] - t[0][0], t[2][1] - t[0][1]),
      ];

      if ([...modelEdges, ...uvEdges].some((edge) => edge < EPSILON)) {
        continue;
      }

      modelPerimeter += modelEdges[0] + modelEdges[1] + modelEdges[2];
      uvPerimeter += uvEdges[0] + uvEdges[1] + uvEdges[2];
    }
  }

  return Math.abs(uvPerimeter) >= EPSILON
    ? modelPerimeter / uvPerimeter
    : INVALID_MATERIAL_SCALE_FACTOR;
}

const MATERIAL_SCALE_FACTOR_LOD = 2;

interface MaterialScaleFactorBatch {
  // the batch material's parent, which the game keys factors by
  material: bigint;
  polygonGroup: PolygonGroup;
}

function findHierarchy(hierarchies: Hierarchy[], name: string) {
  let found: Hierarchy | undefined;

  parseHierarchies(hierarchies, null, (hierarchy) => {
    if (found === undefined && hierarchy.name === name) found = hierarchy;

    return null;
  });

  return found;
}

interface MaterialTree {
  parents: Map<bigint, bigint>;
  shadowVolumes: Set<bigint>;
}

function lodBatches(
  sc2: SC2,
  scg: ScgPolygonGroups,
  materials: MaterialTree,
  name: string,
) {
  const hierarchy = findHierarchy(sc2["#hierarchy"], name);
  const batches: MaterialScaleFactorBatch[] = [];

  // the game only logs a missing part
  if (hierarchy === undefined) return batches;

  const components = Array.from(
    { length: hierarchy.components.count },
    (_, index) => hierarchy.components[index.toString().padStart(4, "0")],
  );

  for (const component of components as Component[]) {
    if (component["comp.typename"] !== "RenderComponent") continue;

    const renderObject = component["rc.renderObj"];

    for (let index = 0; index < renderObject["ro.batchCount"]; index++) {
      if (renderObject[`rb${index}.lodIndex`] !== MATERIAL_SCALE_FACTOR_LOD) {
        continue;
      }

      const batch =
        renderObject["ro.batches"][index.toString().padStart(4, "0")];
      const material = materials.parents.get(batch["rb.nmatname"]);
      const polygonGroup = scg.get(batch["rb.datasource"]);

      // a root material's parent is null, a key no material looks up
      if (material === undefined || polygonGroup === undefined) continue;

      if (materials.shadowVolumes.has(material)) continue;

      batches.push({ material, polygonGroup });
    }
  }

  return batches;
}

/**
 * TankFactoryUtils::CalculateMaterialScaleFactors at LOD 2, keyed by root
 * material. The game searches the entities it builds from these nodes in
 * order and the first batch of each material wins: `track_L_01` and
 * `track_R_01` (`chassis_track_L_01`, or the legacy `chassis_track_L`),
 * `chassis_R` and `chassis_L` (`chassis_chassis_R` and `chassis_chassis_L`),
 * then `HullSkeleton`, merged per material from the hull, turret, mask and gun
 * nodes of the mounted modules.
 */
export function calculateMaterialScaleFactors(
  sc2: SC2,
  scg: ScgPolygonGroups,
  hullSkeletonParts: string[],
) {
  const materials: MaterialTree = {
    parents: new Map(),
    shadowVolumes: new Set(),
  };
  const factors = new Map<bigint, number>();

  for (const node of sc2["#dataNodes"]) {
    const id = bufferToBigInt(node["#id"]);
    const fxName =
      node.fxName ??
      (typeof node.configCount === "number"
        ? node.configArchive_0.fxName
        : undefined);

    if (node.parentMaterialKey !== undefined) {
      materials.parents.set(id, node.parentMaterialKey);
    }

    if (fxName?.includes("ShadowVolume")) materials.shadowVolumes.add(id);
  }

  const hasNode = (name: string) =>
    findHierarchy(sc2["#hierarchy"], name) !== undefined;
  const leftTrack = hasNode("chassis_track_L_01")
    ? "chassis_track_L_01"
    : "chassis_track_L";
  const rightTrack = hasNode("chassis_track_R_01")
    ? "chassis_track_R_01"
    : "chassis_track_R";

  for (const name of [
    leftTrack,
    rightTrack,
    "chassis_chassis_R",
    "chassis_chassis_L",
  ]) {
    for (const { material, polygonGroup } of lodBatches(
      sc2,
      scg,
      materials,
      name,
    )) {
      if (factors.has(material)) continue;

      factors.set(material, calculateScaleFactorFromPerimeter([polygonGroup]));
    }
  }

  // TODO: port CutMaskFromGun, which rebuilds the gun and mask from the gun
  const hullSkeleton = new Map<bigint, PolygonGroup[]>();

  for (const name of hullSkeletonParts) {
    for (const { material, polygonGroup } of lodBatches(
      sc2,
      scg,
      materials,
      name,
    )) {
      hullSkeleton.set(material, [
        ...(hullSkeleton.get(material) ?? []),
        polygonGroup,
      ]);
    }
  }

  for (const [material, polygonGroups] of hullSkeleton) {
    if (factors.has(material)) continue;

    factors.set(material, calculateScaleFactorFromPerimeter(polygonGroups));
  }

  return factors;
}
