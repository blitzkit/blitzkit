import { sum, times } from "lodash-es";
import { Color, SRGBColorSpace, Vector3 } from "three";
import { LUMINANCE_COEFFICIENTS } from "../../../config/maps";
import { readFloat, type EffectiveMaterial } from "./materials";

const COEFFICIENT_COUNT = 9;

// The bands of spherical-lit-materials-vp.sl
function basis({ x, y, z }: Vector3) {
  return [
    0.282094,
    0.325734 * y,
    0.325734 * z,
    0.325734 * x,
    0.273136 * y * x,
    0.273136 * y * z,
    0.078847 * (3 * z ** 2 - 1),
    0.273136 * z * x,
    0.136568 * (x ** 2 - y ** 2),
  ];
}

// The light the game baked for a whole tree, where it's brightest. Three's sun and
// sky shade the rest of it.
export function treeLight(
  { fxName = "", properties }: EffectiveMaterial,
  harmonics?: ArrayBuffer,
) {
  if (!fxName.includes("SphericalLit") || harmonics === undefined) return null;

  const values = new Float32Array(new Uint8Array(harmonics).slice().buffer);
  const channels = [0, 1, 2].map((channel) =>
    times(COEFFICIENT_COUNT, (index) => values[index * 3 + channel]),
  );
  const [, y, z, x] = channels[0].map((_, index) =>
    sum(
      channels.map(
        (channel, component) =>
          channel[index] * LUMINANCE_COEFFICIENTS[component],
      ),
    ),
  );
  const weights = basis(new Vector3(x, y, z).normalize());
  // Vertices of trees with leaves have an occlusion of a half where there is none
  const scale = fxName.includes("SpeedTree")
    ? readFloat(properties.shOcclusionMult, 2)
    : 2;
  const [red, green, blue] = channels.map(
    (channel) =>
      scale *
      sum(channel.map((coefficient, index) => coefficient * weights[index])),
  );

  // The game multiplies colors as they are stored, not in linear space
  return new Color().setRGB(red, green, blue, SRGBColorSpace).toArray();
}
