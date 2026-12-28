import {
  DoubleSide,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Texture,
} from "three";
import {
  MAP_BASE_CIRCLE_COLORS,
  MAP_BASE_CIRCLE_VERTICAL_OFFSET_DISTANCES,
  MAP_BASE_CIRCLE_VERTICAL_OFFSETS,
} from "../../../config/mapBases";
import type { MapBaseOwner } from "../../../types/mapBaseOwner";
import type { MapFog } from "../extras";
import {
  fogDefines,
  fogFragment,
  fogFragmentPars,
  fogUniforms,
  fogVertex,
  fogVertexPars,
} from "./fog";

// Ports the client's Textured material as BaseCircleGenerator sets it up
export function createBaseCircleMaterial(
  albedo: Texture,
  owner: MapBaseOwner,
  fog: MapFog | null,
) {
  const color = MAP_BASE_CIRCLE_COLORS.get(owner)!;

  return new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    defines: fogDefines(fog),
    uniforms: {
      albedo: { value: albedo },
      flatColor: { value: new Vector3(...color) },
      verticalOffsets: {
        value: new Vector2(...MAP_BASE_CIRCLE_VERTICAL_OFFSETS),
      },
      verticalOffsetDistances: {
        value: new Vector2(...MAP_BASE_CIRCLE_VERTICAL_OFFSET_DISTANCES),
      },
      ...fogUniforms(fog),
    },
    vertexShader: /* glsl */ `
      attribute float offsetWeight;
      uniform vec2 verticalOffsets;
      uniform vec2 verticalOffsetDistances;
      varying vec2 vUv;
      ${fogVertexPars}

      void main() {
        vec3 toCamera = cameraPosition - modelMatrix[3].xyz;
        vec2 bounds = verticalOffsetDistances * verticalOffsetDistances;
        float amount = clamp(
          (dot(toCamera, toCamera) - bounds.x) / (bounds.y - bounds.x),
          0.0,
          1.0
        );
        float verticalOffset = mix(verticalOffsets.x, verticalOffsets.y, amount);
        vec4 mvPosition =
          modelViewMatrix *
          vec4(position + vec3(0.0, 0.0, verticalOffset * offsetWeight), 1.0);

        vUv = uv;
        gl_Position = projectionMatrix * mvPosition;
        ${fogVertex("mvPosition.xyz")}
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D albedo;
      uniform vec3 flatColor;
      varying vec2 vUv;
      ${fogFragmentPars}

      void main() {
        vec4 color = texture2D(albedo, vUv);

        color.rgb *= flatColor;
        ${fogFragment()}

        gl_FragColor = color;
      }
    `,
  });
}
