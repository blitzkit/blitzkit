// Data/3d/Tanks/NumberPlateAtlases.yaml

export interface NumberPlateAtlasesYaml {
  Atlases: Record<string, NumberPlateAtlasYaml>;
  DefaultAtlas: string;
}

// symbol UVs are scaled, then offset, into the symbol's cell of the texture
export interface NumberPlateAtlasYaml {
  SymbolUvScale: [number, number];
  SymbolUvScaleOverrides?: Record<string, [number, number]>;
  SymbolUvOffsets: Record<string, [number, number]>;
}
