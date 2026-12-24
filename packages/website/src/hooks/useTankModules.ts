import { alias } from "@blitzkit/core";
import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { Matrix4, Mesh, Vector3, type Object3D } from "three";
import { GLTFLoader } from "three-stdlib";
import { api } from "../api/dynamic";
import {
  moduleKindOfMesh,
  modulesModelPath,
} from "../core/blitzkit/modulesModel";
import { autoSmooth } from "../core/three/autoSmooth";
import { flattenNodes } from "../core/three/flattenNodes";
import { selectModelNodes } from "../core/three/selectModelNodes";
import { Tankopedia } from "../stores/tankopedia";
import { resolveTankOrigins } from "../tankopedia/resolveTankOrigins";
import { DuelSide } from "../types/duelSide";
import {
  ModuleKind,
  type TankModule,
  type TankModules,
} from "../types/modules";
import { useDispose } from "./useDispose";
import { useDuelModels } from "./useDuelModels";

const tanks = await api.tanks();

interface PlacedMesh {
  mesh: Mesh;
  matrix: Matrix4;
}

function placedMeshes(roots: Object3D[], placement: Matrix4) {
  const placed: PlacedMesh[] = [];

  for (const { object, matrix } of flattenNodes(roots)) {
    if (!(object instanceof Mesh)) continue;

    placed.push({ mesh: object, matrix: matrix.premultiply(placement) });
  }

  return placed;
}

// plate thicknesses are looked up by these names' prefixes
function moduleName(kind: ModuleKind, meshName: string) {
  switch (kind) {
    case ModuleKind.Track:
      return `chassis_${meshName}`;

    case ModuleKind.Gun:
      return `gun_${meshName}`;
  }

  return `module_${meshName}`;
}

function dataSetModules(roots: Object3D[], origin: Vector3) {
  const modules: TankModule[] = [];
  const placement = new Matrix4().setPosition(origin);

  for (const { mesh, matrix } of placedMeshes(roots, placement)) {
    const kind = moduleKindOfMesh(mesh.name);

    // armor is drawn from the game's collision meshes instead
    if (kind === ModuleKind.Armor) continue;

    const name = moduleName(kind, mesh.name);
    const geometry = autoSmooth(mesh.geometry);

    modules.push({ id: mesh.uuid, name, kind, geometry, matrix });
  }

  return modules;
}

function visualModules(roots: Object3D[], kind: ModuleKind) {
  const modules: TankModule[] = [];
  const placement = new Matrix4();

  for (const { mesh, matrix } of placedMeshes(roots, placement)) {
    const name = moduleName(kind, mesh.name);

    modules.push({
      id: mesh.uuid,
      name,
      kind,
      geometry: mesh.geometry,
      matrix,
    });
  }

  return modules;
}

// the protagonist's modules, placed in the spaces of the hull, the turret
// container and the gun container. Tanks the modules data set doesn't cover
// only have the tracks and gun of their visual model.
export function useTankModules(hasModules: boolean) {
  const id = Tankopedia.use(
    (state) => state.members[DuelSide.Protagonist].tank,
  );
  const models = useDuelModels(DuelSide.Protagonist);
  const path = hasModules
    ? modulesModelPath(tanks.tanks[id])
    : alias("models_tanks", `${id}/model.glb`);
  const gltf = useLoader(GLTFLoader, path);

  useDispose(gltf, path);

  const { tank, turret, gun, track } = models;

  const tankModules = useMemo(() => {
    const nodes = hasModules ? gltf.scene.children : Object.values(gltf.nodes);
    const selected = selectModelNodes(nodes, turret.model_id, gun.model_id);

    if (!hasModules) {
      const trackNodes = [...selected.wheels, ...selected.tracks];
      const gunNodes = gun.mask
        ? [...selected.gun, ...selected.mask]
        : selected.gun;

      return {
        hull: visualModules(trackNodes, ModuleKind.Track),
        turret: [],
        gun: visualModules(gunNodes, ModuleKind.Gun),
      } satisfies TankModules;
    }

    const chassis = nodes.filter((node) => node.name === "chassis");
    const origins = resolveTankOrigins({ tank, turret, gun, track });
    const tankOrigin = new Vector3();
    const turretPivot = origins.hull.clone().add(origins.turret);

    return {
      hull: dataSetModules([...chassis, ...selected.hull], tankOrigin),
      turret: dataSetModules(selected.turret, turretPivot),
      gun: dataSetModules(selected.gun, origins.pivot),
    } satisfies TankModules;
  }, [gltf, hasModules, tank, turret, gun, track]);

  return tankModules;
}
