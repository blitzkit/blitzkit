import {
  BatchedMesh,
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  SkinnedMesh,
  Vector3,
  type BufferGeometry,
  type Material,
  type Object3D,
  type PerspectiveCamera,
} from "three";
import { MAP_LOD_OVERLAP } from "../../config/maps";
import { isBatchable } from "./materials";

type Instance = [batch: BatchedMesh, id: number];

interface LodLevel {
  near: number;
  far: number;
  node: Object3D;
  instances: Instance[];
}

interface LodRoot {
  position: Vector3;
  levels: LodLevel[];
  active: number;
}

export interface MapBatches {
  has(object: Object3D): boolean;
  update(camera: PerspectiveCamera, distanceScale?: number): void;
  showLevel(level: number): void;
  setFade(meshes: Object3D[], fade: number): void;
  setHidden(root: Object3D, hidden: boolean): void;
  setMatrix(mesh: Object3D, matrix: Matrix4): void;
  dispose(): void;
}

const HIDDEN_LEVEL = -2;

const color = new Color();
const cameraPosition = new Vector3();
const worldToScene = new Matrix4();

function attributeSignature(geometry: BufferGeometry) {
  return Object.entries(geometry.attributes)
    .map(
      ([name, attribute]) =>
        `${name}:${attribute.itemSize}:${attribute.normalized}`,
    )
    .sort()
    .join(",");
}

export function createBatches(scene: Object3D) {
  scene.updateMatrixWorld(true);

  const sceneInverse = scene.matrixWorld.clone().invert();
  const groups = new Map<string, Mesh[]>();

  scene.traverse((object) => {
    if (
      !(object instanceof Mesh) ||
      object instanceof InstancedMesh ||
      object instanceof SkinnedMesh ||
      !object.visible ||
      !object.geometry.index ||
      !isBatchable(object)
    ) {
      return;
    }

    const material = object.material as Material;
    const key = [
      material.uuid,
      object.customDepthMaterial?.uuid,
      object.castShadow,
      object.receiveShadow,
      attributeSignature(object.geometry),
    ].join("|");

    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(object);
  });

  const instances = new Map<Object3D, Instance>();
  const batches: BatchedMesh[] = [];

  for (const meshes of groups.values()) {
    const [first] = meshes;
    const geometries = [...new Set(meshes.map((mesh) => mesh.geometry))];
    const vertexCount = geometries.reduce(
      (sum, geometry) => sum + geometry.getAttribute("position").count,
      0,
    );
    const indexCount = geometries.reduce(
      (sum, geometry) => sum + geometry.index!.count,
      0,
    );
    const batch = new BatchedMesh(
      meshes.length,
      vertexCount,
      indexCount,
      first.material as Material,
    );
    const geometryIds = new Map(
      geometries.map((geometry) => [geometry, batch.addGeometry(geometry)]),
    );
    const matrix = new Matrix4();

    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    batch.customDepthMaterial = first.customDepthMaterial;
    batch.frustumCulled = false;
    batch.perObjectFrustumCulled = true;
    batch.sortObjects = (first.material as Material).transparent;

    for (const mesh of meshes) {
      const id = batch.addInstance(geometryIds.get(mesh.geometry)!);

      batch.setMatrixAt(
        id,
        matrix.multiplyMatrices(sceneInverse, mesh.matrixWorld),
      );
      batch.setColorAt(id, color.setRGB(1, 1, 1));
      instances.set(mesh, [batch, id]);
      mesh.visible = false;
    }

    batches.push(batch);
    scene.add(batch);
  }

  const roots: LodRoot[] = [];

  scene.traverse((object) => {
    const distances = object.userData.lodDistances as number[] | undefined;

    if (!distances) return;

    const levels = object.children
      .filter((child) => child.userData.lod !== undefined)
      .sort((a, b) => a.userData.lod - b.userData.lod)
      .map((node, order, nodes) => {
        const index: number = node.userData.lod;
        const next: number =
          order === nodes.length - 1
            ? index
            : nodes[order + 1].userData.lod - 1;
        const levelInstances: Instance[] = [];

        node.traverse((child) => {
          const instance = instances.get(child);

          if (instance) levelInstances.push(instance);
        });

        return {
          near: order === 0 ? 0 : distances[index - 1] * (1 - MAP_LOD_OVERLAP),
          far: distances[next] * (1 + MAP_LOD_OVERLAP),
          node,
          instances: levelInstances,
        };
      });

    if (levels.length === 0) return;

    roots.push({
      position: object
        .getWorldPosition(new Vector3())
        .applyMatrix4(sceneInverse),
      levels,
      active: -1,
    });
  });

  const lodHidden = new Set<Instance>();
  const stateHidden = new Set<Instance>();

  function applyVisibility(instance: Instance) {
    instance[0].setVisibleAt(
      instance[1],
      !lodHidden.has(instance) && !stateHidden.has(instance),
    );
  }

  function setLevelVisible(level: LodLevel, visible: boolean) {
    level.node.visible = visible;

    for (const instance of level.instances) {
      if (visible) lodHidden.delete(instance);
      else lodHidden.add(instance);

      applyVisibility(instance);
    }
  }

  function activate(root: LodRoot, active: number) {
    if (active === root.active) return;

    if (root.active < 0) {
      root.levels.forEach((level, index) =>
        setLevelVisible(level, index === active),
      );
    } else {
      setLevelVisible(root.levels[root.active], false);

      if (active >= 0) setLevelVisible(root.levels[active], true);
    }

    root.active = active;
  }

  // Goes up from the object, since nodes that draw nothing are detached from
  // their parents
  function isWithin(object: Object3D, root: Object3D) {
    let current: Object3D | null = object;

    while (current !== null && current !== root) current = current.parent;

    return current === root;
  }

  return {
    has(object) {
      return instances.has(object);
    },

    update(camera, distanceScale = 1) {
      // The client's zoom factor, the tangent of half the horizontal field of
      // view
      const scale = distanceScale / camera.projectionMatrix.elements[0];

      scene.updateWorldMatrix(true, false);
      camera
        .getWorldPosition(cameraPosition)
        .applyMatrix4(worldToScene.copy(scene.matrixWorld).invert());

      for (const root of roots) {
        const distance = cameraPosition.distanceTo(root.position) * scale;

        if (root.active >= 0) {
          const { near, far } = root.levels[root.active];

          // The levels overlap, so one on the edge doesn't flicker
          if (distance >= near && distance <= far) continue;
        }

        let active = root.levels.findIndex(({ far }) => distance < far);

        if (active === -1) active = HIDDEN_LEVEL;

        activate(root, active);
      }
    },

    // For views with no meaningful distance, like an orthographic top-down
    showLevel(level: number) {
      for (const root of roots) {
        activate(root, Math.min(level, root.levels.length - 1));
      }
    },

    setFade(meshes: Object3D[], fade: number) {
      for (const mesh of meshes) {
        const instance = instances.get(mesh);

        if (instance)
          instance[0].setColorAt(instance[1], color.setRGB(fade, fade, fade));
      }
    },

    setHidden(root: Object3D, hidden: boolean) {
      root.visible = !hidden;

      for (const [mesh, instance] of instances) {
        if (!isWithin(mesh, root)) continue;

        if (hidden) stateHidden.add(instance);
        else stateHidden.delete(instance);

        applyVisibility(instance);
      }
    },

    setMatrix(mesh: Object3D, matrix: Matrix4) {
      const instance = instances.get(mesh);

      if (instance) instance[0].setMatrixAt(instance[1], matrix);
    },

    dispose() {
      for (const batch of batches) {
        batch.removeFromParent();
        batch.dispose();
      }

      for (const mesh of instances.keys()) mesh.visible = true;

      for (const root of roots) {
        for (const level of root.levels) level.node.visible = true;
      }
    },
  } satisfies MapBatches;
}
