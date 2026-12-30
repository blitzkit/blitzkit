// Data/Configs/TechTree/<nation>_tree.yaml
export interface NationTreeYamlTank {
  position: [number, number];
}

export interface NationTreeYaml {
  premium_rows: number;
  tanks: Record<string, NationTreeYamlTank>;
}
