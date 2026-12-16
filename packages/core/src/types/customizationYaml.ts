// Data/3d/Customization.yaml

export type CustomizationYaml = Record<string, CustomizationYamlItem>;

export interface CustomizationYamlItem {
  Name: string;
  // the part's .sc2, from Data/3d
  Path: string;
}
