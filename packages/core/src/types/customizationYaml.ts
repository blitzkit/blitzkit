// Data/3d/Customization.yaml

export type CustomizationYaml = Record<string, CustomizationYamlItem>;

export interface CustomizationYamlItem {
  Name: string;
  Path: string;
}
