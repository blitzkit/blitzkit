// Data/XML/item_defs/vehicles/common/combat_roles.yaml
export type CombatRolesYaml = Record<
  string,
  {
    id: number;
    default_abilities: string[];
    // Only on the roles that the lobby's role card can show
    overlay_background?: string;
    overlay_background_2x?: string;
  }
>;
