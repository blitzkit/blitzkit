import { Box3, Sphere, type Frustum } from "three";
import { groupBy } from "lodash-es";
import { MAP_CULLING_CELL_SIZE } from "../../config/maps";
import type { MapInstance } from "./mapInstance";

enum Containment {
  Outside,
  Intersecting,
  Inside,
}

interface CullingCell {
  bounds: Sphere;
  containment: Containment;
  instances: MapInstance[];
}

const instanceBox = new Box3();

function containmentOf(frustum: Frustum, sphere: Sphere) {
  let containment = Containment.Inside;

  for (const plane of frustum.planes) {
    const distance = plane.distanceToPoint(sphere.center);

    if (distance < -sphere.radius) return Containment.Outside;
    if (distance < sphere.radius) containment = Containment.Intersecting;
  }

  return containment;
}

function createCell(instances: MapInstance[]) {
  const box = new Box3();

  for (const instance of instances) {
    box.union(instance.bounds.getBoundingBox(instanceBox));
  }

  return {
    bounds: box.getBoundingSphere(new Sphere()),
    containment: Containment.Inside,
    instances,
  } satisfies CullingCell;
}

// Culls the instances by the cell of the map they are in, and one by one only
// where a cell is partly in view
export class InstanceCulling {
  private cells: CullingCell[];
  // Those that left their cells
  private moving = new Set<MapInstance>();

  constructor(instances: MapInstance[]) {
    const cells = groupBy(instances, ({ bounds }) => {
      const column = Math.floor(bounds.center.x / MAP_CULLING_CELL_SIZE);
      const row = Math.floor(bounds.center.y / MAP_CULLING_CELL_SIZE);

      return `${column}-${row}`;
    });

    this.cells = Object.values(cells).map(createCell);
  }

  release(instance: MapInstance) {
    if (this.moving.has(instance)) return;

    this.moving.add(instance);

    for (const cell of this.cells) {
      const index = cell.instances.indexOf(instance);

      if (index === -1) continue;

      cell.instances.splice(index, 1);

      break;
    }
  }

  cull(frustum: Frustum, moved: boolean) {
    for (const instance of this.moving) {
      if (!moved && !instance.displaced) continue;

      instance.displaced = false;
      instance.setInView(frustum.intersectsSphere(instance.bounds));
    }

    if (!moved) return;

    for (const cell of this.cells) {
      const containment = containmentOf(frustum, cell.bounds);

      if (
        containment === cell.containment &&
        containment !== Containment.Intersecting
      ) {
        continue;
      }

      cell.containment = containment;

      for (const instance of cell.instances) {
        instance.setInView(
          containment === Containment.Intersecting
            ? frustum.intersectsSphere(instance.bounds)
            : containment === Containment.Inside,
        );
      }
    }
  }

  showAll() {
    for (const instance of this.moving) instance.setInView(true);

    for (const cell of this.cells) {
      cell.containment = Containment.Inside;

      for (const instance of cell.instances) instance.setInView(true);
    }
  }
}
