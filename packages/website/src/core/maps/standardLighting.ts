import {
  Color,
  Fog,
  FogExp2,
  Mesh,
  ShaderMaterial,
  SRGBColorSpace,
  type Object3D,
  type Scene,
  type Texture,
} from "three";
import { MAP_FOG_MIN_STRENGTH } from "../../config/maps";
import type { MapFog, MapSceneExtras } from "./extras";

export interface StandardLighting {
  // 0 leaves the fog out, 1 draws it whole
  setFogStrength(strength: number): void;
  dispose(): void;
}

function findEnvironment(map: Object3D) {
  const environments: Texture[] = [];

  map.traverse((object) => {
    if (
      object instanceof Mesh &&
      object.material instanceof ShaderMaterial &&
      object.material.userData.sky
    ) {
      environments.push(object.material.uniforms.environment.value);
    }
  });

  return environments[0];
}

// three's closest to the game's fog
// TODO: port the limit, the atmosphere and the halfspace, which three has none of
function createFog(source: MapFog) {
  const [red, green, blue] = source.color;
  const color = new Color().setRGB(red, green, blue, SRGBColorSpace);

  return source.linear
    ? new Fog(color, source.start, source.end)
    : new FogExp2(color, source.density);
}

// What lights the standard materials other than the sun. Goes after the
// materials are converted. There's no tone mapping because the game has none
// and its lights are tuned for that.
export function createStandardLighting(map: Object3D, scene: Scene) {
  const info = map.userData as MapSceneExtras;
  const source = info.fog!;
  const fog = createFog(source);

  scene.environment = findEnvironment(map);
  scene.fog = source.enabled ? fog : null;

  return {
    setFogStrength(strength) {
      if (fog instanceof FogExp2) {
        fog.density = source.density * strength;
      } else {
        const scale = 1 / Math.max(strength, MAP_FOG_MIN_STRENGTH);

        fog.near = source.start * scale;
        fog.far = source.end * scale;
      }
    },

    dispose() {
      scene.environment = null;
      scene.fog = null;
    },
  } satisfies StandardLighting;
}
