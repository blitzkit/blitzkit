import { groupBy, partition } from "lodash-es";
import {
  Color,
  Frustum,
  InstancedMesh,
  Matrix4,
  Mesh,
  ShaderMaterial,
  SkinnedMesh,
  Vector3,
  type BufferGeometry,
  type Camera,
  type Material,
  type Object3D,
  type PerspectiveCamera,
} from "three";
import { MAP_INSTANCING_MIN_COUNT, MAP_LOD_OVERLAP } from "../../config/maps";
import type { MapBatch } from "../../types/mapBatch";
import { MapRenderOrder } from "../../types/mapRenderOrder";
import type { MapNodeExtras } from "./extras";
import { InstanceCulling } from "./instanceCulling";
import { InstancedBatch } from "./instancedBatch";
import { MapInstance } from "./mapInstance";
import { isBatchable } from "./materials";
import { cloneSharingUniforms } from "./materials/cloneSharingUniforms";
import { MultiDrawBatch } from "./multiDrawBatch";

interface LodLevel {
  near: number;
  far: number;
  node: Object3D;
  instances: MapInstance[];
}

interface LodRoot {
  position: Vector3;
  levels: LodLevel[];
  active: number;
}

export interface MapBatches {
  has(object: Object3D): boolean;
  update(camera: PerspectiveCamera): void;
  showLevel(level: number): void;
  setFade(meshes: Object3D[], fade: number): void;
  setHidden(root: Object3D, hidden: boolean): void;
  setMatrix(mesh: Object3D, matrix: Matrix4): void;
  // Goes last in a frame. Null leaves everything in, for frames that draw
  // shadows.
  cull(camera: Camera | null): void;
  dispose(): void;
}

const cameraPosition = new Vector3();
const worldToScene = new Matrix4();
const sceneToClip = new Matrix4();
const frustum = new Frustum();

function attributeSignature(geometry: BufferGeometry) {
  return Object.entries(geometry.attributes)
    .map(
      ([name, attribute]) =>
        `${name}:${attribute.itemSize}:${attribute.normalized}`,
    )
    .sort()
    .join(",");
}

// The light baked for each, of trees
function lightsOf(meshes: Mesh[]) {
  return meshes.map(({ userData }) => {
    const { light } = userData as MapNodeExtras;

    return light === undefined ? new Color(1, 1, 1) : new Color(...light);
  });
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

  const instances = new Map<Object3D, MapInstance>();
  const instancedMaterials = new Map<Material, Material>();
  const batches: MapBatch[] = [];

  function addBatch(
    meshes: Mesh[],
    matrices: Matrix4[],
    batch: InstancedBatch | MultiDrawBatch,
  ) {
    const [first] = meshes;

    batch.mesh.castShadow = first.castShadow;
    batch.mesh.receiveShadow = first.receiveShadow;
    batch.mesh.customDepthMaterial = first.customDepthMaterial;
    batch.mesh.renderOrder = first.renderOrder;

    meshes.forEach((mesh, id) => {
      const instance = new MapInstance(
        batch,
        id,
        mesh.geometry.boundingSphere!,
        matrices[id],
        mesh.material instanceof ShaderMaterial,
      );

      instances.set(mesh, instance);
      mesh.visible = false;
    });

    batches.push(batch);
    scene.add(batch.mesh);
  }

  function instancedMaterial(source: Material) {
    // One material drawing both kinds of batches would switch programs between
    // them every frame
    if (!instancedMaterials.has(source)) {
      const material = cloneSharingUniforms(source);

      instancedMaterials.set(source, material);
    }

    return instancedMaterials.get(source)!;
  }

  function sceneMatrices(meshes: Mesh[]) {
    return meshes.map((mesh) =>
      new Matrix4().multiplyMatrices(sceneInverse, mesh.matrixWorld),
    );
  }

  for (const meshes of groups.values()) {
    const [first] = meshes;
    const material = first.material as Material;
    const isAlphaTested = first.renderOrder === MapRenderOrder.AlphaTested;
    const byGeometry = Object.values(
      groupBy(meshes, (mesh) => mesh.geometry.uuid),
    );
    // Transparent ones have to be sorted with every other of their material
    const [repeated, scarce] = partition(
      byGeometry,
      (copies) =>
        !material.transparent && copies.length >= MAP_INSTANCING_MIN_COUNT,
    );
    const rest = scarce.flat();

    for (const mesh of meshes) {
      if (mesh.geometry.boundingSphere === null) {
        mesh.geometry.computeBoundingSphere();
      }
    }

    for (const copies of repeated) {
      const matrices = sceneMatrices(copies);
      const batch = new InstancedBatch(
        copies[0],
        instancedMaterial(material),
        matrices,
        lightsOf(copies),
        isAlphaTested,
      );

      addBatch(copies, matrices, batch);
    }

    if (rest.length === 0) continue;

    const matrices = sceneMatrices(rest);
    const batch = new MultiDrawBatch(
      rest,
      matrices,
      lightsOf(rest),
      material.transparent || isAlphaTested,
    );

    addBatch(rest, matrices, batch);
  }

  const culling = new InstanceCulling([...instances.values()]);
  const lastSceneToClip = new Matrix4();
  const lastLodPosition = new Vector3();
  let lastLodScale = 0;
  let isLodForced = true;
  let isEverythingShown = true;

  const roots: LodRoot[] = [];

  scene.traverse((object) => {
    const distances = object.userData.lodDistances as number[] | undefined;

    if (!distances) return;

    const levels = object.children
      .filter((child) => child.userData.lod !== undefined)
      .sort((a, b) => a.userData.lod - b.userData.lod)
      .map((node, order, nodes) => {
        const index: number = node.userData.lod;
        const levelInstances: MapInstance[] = [];
        // The game hides objects past their last level, from further away than its
        // players get
        let far = Infinity;

        if (order < nodes.length - 1) {
          far =
            distances[nodes[order + 1].userData.lod - 1] *
            (1 + MAP_LOD_OVERLAP);
        }

        node.traverse((child) => {
          const instance = instances.get(child);

          if (instance) levelInstances.push(instance);
        });

        return {
          near: order === 0 ? 0 : distances[index - 1] * (1 - MAP_LOD_OVERLAP),
          far,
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

  function setLevelVisible(level: LodLevel, visible: boolean) {
    level.node.visible = visible;

    for (const instance of level.instances) instance.setInLevel(visible);
  }

  function activate(root: LodRoot, active: number) {
    if (active === root.active) return;

    if (root.active < 0) {
      root.levels.forEach((level, index) =>
        setLevelVisible(level, index === active),
      );
    } else {
      setLevelVisible(root.levels[root.active], false);
      setLevelVisible(root.levels[active], true);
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

    update(camera) {
      // The client's zoom factor, the tangent of half the horizontal field of
      // view
      const scale = 1 / camera.projectionMatrix.elements[0];

      scene.updateWorldMatrix(true, false);
      camera
        .getWorldPosition(cameraPosition)
        .applyMatrix4(worldToScene.copy(scene.matrixWorld).invert());

      if (
        !isLodForced &&
        scale === lastLodScale &&
        cameraPosition.equals(lastLodPosition)
      ) {
        return;
      }

      isLodForced = false;
      lastLodScale = scale;
      lastLodPosition.copy(cameraPosition);

      for (const root of roots) {
        const distance = cameraPosition.distanceTo(root.position) * scale;

        if (root.active >= 0) {
          const { near, far } = root.levels[root.active];

          // The levels overlap, so one on the edge doesn't flicker
          if (distance >= near && distance <= far) continue;
        }

        activate(
          root,
          root.levels.findIndex(({ far }) => distance < far),
        );
      }
    },

    // For views with no meaningful distance, like an orthographic top-down
    showLevel(level: number) {
      isLodForced = true;

      for (const root of roots) {
        activate(root, Math.min(level, root.levels.length - 1));
      }
    },

    setFade(meshes: Object3D[], fade: number) {
      for (const mesh of meshes) instances.get(mesh)?.setFade(fade);
    },

    setHidden(root: Object3D, hidden: boolean) {
      root.visible = !hidden;

      for (const [mesh, instance] of instances) {
        if (isWithin(mesh, root)) instance.setInState(!hidden);
      }
    },

    setMatrix(mesh: Object3D, matrix: Matrix4) {
      const instance = instances.get(mesh);

      if (instance === undefined) return;

      culling.release(instance);
      instance.setMatrix(matrix);
    },

    cull(camera) {
      if (camera === null) {
        isEverythingShown = true;
        culling.showAll();

        for (const batch of batches) batch.flush(null, true);

        return;
      }

      scene.updateWorldMatrix(true, false);
      sceneToClip
        .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
        .multiply(scene.matrixWorld);
      cameraPosition
        .setFromMatrixPosition(camera.matrixWorld)
        .applyMatrix4(worldToScene.copy(scene.matrixWorld).invert());

      const moved = isEverythingShown || !sceneToClip.equals(lastSceneToClip);

      if (moved) {
        frustum.setFromProjectionMatrix(
          sceneToClip,
          camera.coordinateSystem,
          camera.reversedDepth,
        );
      }

      isEverythingShown = false;
      lastSceneToClip.copy(sceneToClip);
      culling.cull(frustum, moved);

      for (const batch of batches) batch.flush(cameraPosition, moved);
    },

    dispose() {
      for (const batch of batches) {
        batch.mesh.removeFromParent();
        batch.dispose();
      }

      for (const material of instancedMaterials.values()) material.dispose();

      for (const mesh of instances.keys()) mesh.visible = true;

      for (const root of roots) {
        for (const level of root.levels) level.node.visible = true;
      }
    },
  } satisfies MapBatches;
}
