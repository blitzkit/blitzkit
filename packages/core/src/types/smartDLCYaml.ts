// s<version>_<patch>.yaml on the SmartDLC server. Every texture format has its
// own pack, named by its .dvpm
export interface SmartDLCYaml {
  dx11: string;
  astc?: string;
  mali?: string;
  adreno?: string;
  tegra?: string;
  PowerVR_iOS?: string;
  PowerVR_Android?: string;
  dynamicContentLocalizationsDir?: string;
}
