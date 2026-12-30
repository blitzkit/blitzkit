import { Sphere, type Matrix4 } from "three";
import type { MapBatch } from "../../types/mapBatch";

// One mesh of the map within the batch that draws it, shown while nothing hides
// it
export class MapInstance {
  // In the scene's space
  readonly bounds = new Sphere();
  // Whether its bounds changed since it was last culled
  displaced = false;

  private inLevel = true;
  private inState = true;
  private inView = true;
  private isFaded = false;

  constructor(
    private batch: MapBatch,
    private id: number,
    private geometryBounds: Sphere,
    matrix: Matrix4,
    private canFade: boolean,
  ) {
    this.bounds.copy(geometryBounds).applyMatrix4(matrix);
  }

  setMatrix(matrix: Matrix4) {
    this.batch.setMatrix(this.id, matrix);
    this.bounds.copy(this.geometryBounds).applyMatrix4(matrix);
    this.displaced = true;
  }

  setFade(fade: number) {
    if (this.canFade) {
      this.batch.setFade(this.id, fade);

      return;
    }

    // Three would darken it by its fade, so it's either there or not
    this.isFaded = fade < 1;
    this.applyVisibility();
  }

  setInLevel(inLevel: boolean) {
    this.inLevel = inLevel;
    this.applyVisibility();
  }

  setInState(inState: boolean) {
    this.inState = inState;
    this.applyVisibility();
  }

  setInView(inView: boolean) {
    this.inView = inView;
    this.applyVisibility();
  }

  private applyVisibility() {
    this.batch.setVisible(
      this.id,
      this.inLevel && this.inState && this.inView && !this.isFaded,
    );
  }
}
