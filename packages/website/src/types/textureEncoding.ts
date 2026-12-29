export interface TextureEncodingRequest {
  // RGBA, all of the same size
  layers: Uint8Array[];
  width: number;
  height: number;
  srgb: boolean;
  // Whether the smaller mipmaps blend across the edges
  repeat: boolean;
  level: number;
}
