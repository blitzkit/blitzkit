// Data/camoSort_configuration.yaml

export interface CamoSortConfigurationYaml {
  // keyed by the shop states' names, higher sorts first
  sortingParams: Record<string, number>;
}
