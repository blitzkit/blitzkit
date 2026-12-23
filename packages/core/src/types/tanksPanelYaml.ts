// Data/UI/Screens3/Lobby/Hangar/TanksPanel/TanksPanel.yaml
export interface TanksPanelYaml {
  Prototypes: TanksPanelControl[];
}

export interface TanksPanelControl {
  name?: string;
  components?: {
    UIDataParamsComponent?: {
      // Expressions, so a string value has quotes of its own
      args: Record<string, string>;
    };
  };
  children?: TanksPanelControl[];
}
