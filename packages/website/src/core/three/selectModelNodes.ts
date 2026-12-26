import type { Object3D } from "three";

export interface ModelNodes {
  hull: Object3D[];
  wheels: Object3D[];
  tracks: Object3D[];
  turret: Object3D[];
  gun: Object3D[];
  mask: Object3D[];
}

// a tank's visual model split into its parts, for one turret and gun
export function selectModelNodes(
  nodes: Iterable<Object3D>,
  turretModelId: number,
  gunModelId: number,
) {
  const turretName = `turret_${turretModelId.toString().padStart(2, "0")}`;
  const gunName = `gun_${gunModelId.toString().padStart(2, "0")}`;
  const maskName = `${gunName}_mask`;
  const selected: ModelNodes = {
    hull: [],
    wheels: [],
    tracks: [],
    turret: [],
    gun: [],
    mask: [],
  };

  for (const node of nodes) {
    switch (node.name) {
      case "hull":
        selected.hull.push(node);

        continue;

      case turretName:
        selected.turret.push(node);

        continue;

      case gunName:
        selected.gun.push(node);

        continue;

      case maskName:
        selected.mask.push(node);

        continue;
    }

    if (node.name.startsWith("chassis_wheel_")) {
      selected.wheels.push(node);
    } else if (node.name.startsWith("chassis_track_")) {
      selected.tracks.push(node);
    }
  }

  return selected;
}
