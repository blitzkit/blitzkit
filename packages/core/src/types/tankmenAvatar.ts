export interface TankmenAvatar {
  roles: unknown;
  skillsByClasses: Record<string, string>;
  skills: {
    [name: string]: {
      userString: string;
      effectDescription: string;
      tipDescription?: string;
      featuresDescription?: string;
      lobbyIcon: string;
      // releases up to 11.22; later clients renamed it to clientFeedback
      icon?: SkillIcon | SkillIcon[];
      clientFeedback?: SkillClientFeedback | SkillClientFeedback[];
      type: BlitzSkillType;
    };
  };
}

export enum BlitzSkillType {
  Continuous = "continuous",
  Trigger = "trigger",
}

interface SkillIcon {
  name: string;
  state: number;
  effect?: string;
  sound?: string;
}

interface SkillClientFeedback {
  icon: string;
  state: number;
  effect?: string;
  sound?: string;
}
