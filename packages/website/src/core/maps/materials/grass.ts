import {
  DoubleSide,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type MeshStandardMaterial,
} from "three";
import type { MapFog, MapMaterialExtras } from "../extras";
import { slotTexture } from "./common";
import {
  fogDefines,
  fogFragment,
  fogFragmentPars,
  fogUniforms,
  fogVertex,
  fogVertexPars,
} from "./fog";
import {
  shadowFragment,
  shadowFragmentPars,
  shadowUniforms,
  shadowVertex,
  shadowVertexPars,
} from "./shadow";

export function createGrassMaterial(
  source: MeshStandardMaterial,
  extras: MapMaterialExtras,
  fog: MapFog | null,
) {
  const receiveShadow = !!extras.shadowReceiver;
  const color = slotTexture(source, "grassColor");
  const density = slotTexture(source, "grassDensity");

  return new ShaderMaterial({
    side: DoubleSide,
    lights: receiveShadow,
    defines: {
      ...(color && { LIGHTMAP: "" }),
      ...(density && { DENSITY_SCALE: "" }),
      ...(receiveShadow && { RECEIVE_SHADOW: "" }),
      ...fogDefines(fog),
    },
    uniforms: {
      ...shadowUniforms(receiveShadow),
      ...fogUniforms(fog),
      albedo: { value: slotTexture(source, "albedo") },
      lightmap: { value: color },
      densityScale: { value: density },
      baseColorMultiplier: { value: extras.baseColorMultiplier ?? 1 },
      visibilityDistance: {
        value: new Vector2(...(extras.visibilityDistance ?? [2500, 1600])),
      },
      cameraBias: { value: extras.cameraBias ?? 0 },
      grassCenter: { value: new Vector3() },
      mapBounds: {
        value: new Vector4(...(extras.mapBounds ?? [-300, -300, 300, 300])),
      },
    },
    vertexShader: /* glsl */ `
      uniform vec4 mapBounds;
      uniform vec2 visibilityDistance;
      uniform vec3 grassCenter;
      uniform sampler2D lightmap;
      uniform sampler2D densityScale;
      varying vec2 vUv;
      varying vec3 vVegetationColor;
      ${shadowVertexPars}
      ${fogVertexPars}

      void main() {
        vUv = uv;

        #ifdef USE_INSTANCING
          mat4 instanceModel = modelMatrix * instanceMatrix;
        #else
          mat4 instanceModel = modelMatrix;
        #endif

        vec4 world = instanceModel * vec4(position, 1.0);
        vec3 pivot = instanceModel[3].xyz;
        vec2 mapPivot = vec2(pivot.x, -pivot.z);
        vec2 colorUv = vec2(
          (mapPivot.x - mapBounds.x) / (mapBounds.z - mapBounds.x),
          1.0 - (mapPivot.y - mapBounds.y) / (mapBounds.w - mapBounds.y)
        );

        #ifdef LIGHTMAP
          vVegetationColor = texture2D(lightmap, colorUv).rgb;
        #else
          vVegetationColor = vec3(1.0);
        #endif

        vec3 toCenter = pivot - grassCenter;
        float scale = 1.0 - clamp(
          (dot(toCenter, toCenter) - visibilityDistance.y) /
            (visibilityDistance.x - visibilityDistance.y),
          0.0,
          1.0
        );

        #ifdef DENSITY_SCALE
          scale *= texture2D(densityScale, colorUv).r;
        #endif

        world.xyz = mix(pivot, world.xyz, scale);

        vec4 viewPosition = viewMatrix * world;

        gl_Position = projectionMatrix * viewPosition;
        ${fogVertex("viewPosition.xyz")}

        if (scale <= 0.001) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);

        ${shadowVertex(
          "world.xyz",
          "vec3(0.0, 1.0, 0.0)",
          "mat4(1.0)",
          "mat3(viewMatrix)",
        )}
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D albedo;
      uniform float baseColorMultiplier;
      varying vec2 vUv;
      varying vec3 vVegetationColor;
      ${shadowFragmentPars}
      ${fogFragmentPars}

      void main() {
        vec4 color = texture2D(albedo, vUv);

        if (color.a < 0.5) discard;

        #ifdef LIGHTMAP
          color.rgb *= vVegetationColor * baseColorMultiplier;
        #endif

        ${shadowFragment}
        ${fogFragment()}

        gl_FragColor = vec4(clamp(color.rgb, 0.0, 1.0), 1.0);
      }
    `,
  });
}
