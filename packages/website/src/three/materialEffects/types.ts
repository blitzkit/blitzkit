/**
 * What a glTF material can't hold. `Map` is the VFS path when read, an index
 * into the extension's textures in a glTF document and a texture info in the
 * glTF JSON. A type rather than an interface, so gltf-transform takes it as a
 * plain JSON attribute of a property.
 */
export type MaterialEffectsDef<Map> = {
  shift?: number[];
  alphaMask?: Map;
  displacement?: DisplacementDef<Map>;
  reflection?: ReflectionDef<Map>;
};

export interface DisplacementDef<Map> {
  map: Map;
  scale: number;
  offset: number[];
  repeat: number[];
  speed: number[];
}

export interface ReflectionDef<Map> {
  cubemap: Map;
  mask?: Map;
  fresnel: number[];
  intensity: number;
}
