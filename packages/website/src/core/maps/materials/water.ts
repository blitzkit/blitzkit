import {
  LessDepth,
  RepeatWrapping,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  type MeshStandardMaterial,
} from "three";
import type { MapFog, MapMaterialExtras } from "../extras";
import { mapTime, slotTexture, SUN_DIRECTION } from "./common";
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

export function createWaterMaterial(
  source: MeshStandardMaterial,
  extras: MapMaterialExtras,
  hasTangent: boolean,
  fog: MapFog | null,
) {
  const normalmap = slotTexture(source, "waterNormal")!;

  normalmap.wrapS = RepeatWrapping;
  normalmap.wrapT = RepeatWrapping;

  const receiveShadow = !!extras.shadowReceiver;

  const material = new ShaderMaterial({
    transparent: true,
    depthFunc: LessDepth,
    lights: receiveShadow,
    defines: {
      ...(extras.renderObject && { RENDER_OBJECT: "" }),
      ...(!extras.renderObject && hasTangent && { MESH_TANGENT: "" }),
      ...(extras.specular && { SPECULAR: "" }),
      ...(receiveShadow && { RECEIVE_SHADOW: "" }),
      ...fogDefines(fog),
    },
    uniforms: {
      ...shadowUniforms(receiveShadow),
      ...fogUniforms(fog),
      ...(receiveShadow && {
        shadowColor: {
          value: new Vector3(...(extras.shadowTint ?? [0.9, 0.9, 0.9])),
        },
      }),
      normalmap: { value: normalmap },
      reflectionMap: { value: null },
      sunDirection: { value: SUN_DIRECTION },
      time: mapTime,
      normal0Scale: { value: extras.normal0Scale ?? 1 },
      normal1Scale: { value: extras.normal1Scale ?? 1 },
      normal0ShiftPerSecond: {
        value: new Vector2(...(extras.normal0ShiftPerSecond ?? [0, 0])),
      },
      normal1ShiftPerSecond: {
        value: new Vector2(...(extras.normal1ShiftPerSecond ?? [0, 0])),
      },
      texCoordTransform: {
        value: new Vector4(...(extras.texCoordTransform ?? [1, 0, 0, 1])),
      },
      inputTangent: { value: new Vector3(...(extras.tangent ?? [1, 0, 0])) },
      fresnelBias: { value: extras.fresnelBias ?? 0 },
      fresnelPower: { value: extras.fresnelPower ?? 0 },
      reflectionTint: {
        value: new Vector3(...(extras.reflectionTint ?? [1, 1, 1])),
      },
      glossiness: { value: extras.specular?.glossiness ?? 0.5 },
      specularity: { value: extras.specular?.specularity ?? 0.5 },
    },
    vertexShader: /* glsl */ `
      #ifdef MESH_TANGENT
        attribute vec3 _tangent;
      #endif

      uniform float time;
      uniform float normal0Scale;
      uniform float normal1Scale;
      uniform vec2 normal0ShiftPerSecond;
      uniform vec2 normal1ShiftPerSecond;
      uniform vec4 texCoordTransform;
      uniform vec3 inputTangent;
      uniform vec3 sunDirection;
      varying vec2 vTexCoord0;
      varying vec2 vTexCoord1;
      varying vec3 vCameraToPoint;
      varying vec3 vLightVec;
      varying mat3 vTangentToMap;
      ${shadowVertexPars}
      ${fogVertexPars}

      vec3 toMapSpace(vec3 direction) {
        return vec3(direction.x, -direction.z, direction.y);
      }

      void main() {
        #ifdef RENDER_OBJECT
          vec3 inNormal = vec3(0.0, 0.0, 1.0);
          vec3 inTangent = inputTangent;
          vec2 texCoord = vec2(
            dot(position.xy, texCoordTransform.xz),
            dot(position.xy, texCoordTransform.yw)
          );
        #else
          vec3 inNormal = normal;
          #ifdef MESH_TANGENT
            vec3 inTangent = _tangent;
          #else
            vec3 inTangent = inputTangent;
          #endif
          vec2 texCoord = uv;
        #endif

        vTexCoord0 = texCoord * normal0Scale + fract(normal0ShiftPerSecond * time);
        vTexCoord1 =
          vec2(texCoord.x + texCoord.y, texCoord.y - texCoord.x) * normal1Scale +
          fract(normal1ShiftPerSecond * time);

        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vec3 n = normalize(toMapSpace(mat3(modelMatrix) * inNormal));
        vec3 t = normalize(toMapSpace(mat3(modelMatrix) * inTangent));
        vec3 b = cross(n, t);
        vec3 cameraToPoint = toMapSpace(worldPosition.xyz - cameraPosition);

        vCameraToPoint = vec3(dot(cameraToPoint, t), dot(cameraToPoint, b), dot(cameraToPoint, n));
        vLightVec = vec3(dot(sunDirection, t), dot(sunDirection, b), dot(sunDirection, n));
        vTangentToMap = mat3(t, b, n);

        vec4 viewPosition = viewMatrix * worldPosition;

        gl_Position = projectionMatrix * viewPosition;
        ${fogVertex("viewPosition.xyz")}

        {
          ${shadowVertex("position", "inNormal")}
        }
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D normalmap;
      uniform samplerCube reflectionMap;
      uniform float fresnelBias;
      uniform float fresnelPower;
      uniform vec3 reflectionTint;
      uniform float glossiness;
      uniform float specularity;
      varying vec2 vTexCoord0;
      varying vec2 vTexCoord1;
      varying vec3 vCameraToPoint;
      varying vec3 vLightVec;
      varying mat3 vTangentToMap;
      ${shadowFragmentPars}
      ${fogFragmentPars}

      void main() {
        vec3 normal0 = texture2D(normalmap, vTexCoord0).rgb;
        vec3 normal1 = texture2D(normalmap, vTexCoord1).rgb;
        vec3 normal = normalize(normal0 + normal1 - 1.0);
        vec3 cameraToPoint = normalize(vCameraToPoint);
        float lambert = max(dot(-cameraToPoint, normal), 0.0);
        float fresnel = fresnelBias + (1.0 - fresnelBias) * pow(1.0 - lambert, fresnelPower);
        vec3 reflected = reflect(cameraToPoint, normal);

        reflected.z = abs(reflected.z);
        reflected = vTangentToMap * reflected;

        // The map's z axis points up
        vec3 reflection =
          textureCube(reflectionMap, vec3(reflected.x, reflected.z, -reflected.y)).rgb;
        vec3 color = reflection * reflectionTint;

        #ifdef SPECULAR
          vec3 halfVector = normalize(normalize(vLightVec) - cameraToPoint);
          float glossPower = pow(5000.0, glossiness);
          float specularTerm =
            pow(max(dot(halfVector, normal), 0.0), glossPower) * (glossPower + 2.0) / 8.0 * specularity;

          color += specularTerm * fresnel * reflection;
        #endif

        ${shadowFragment}

        ${fogFragment}

        gl_FragColor = vec4(clamp(color, 0.0, 1.0), clamp(fresnel, 0.0, 1.0));
      }
    `,
  });

  material.userData.water = true;

  return material;
}
