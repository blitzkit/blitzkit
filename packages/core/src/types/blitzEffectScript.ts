export type BlitzEffectScript = RSN & {
  "#text": string;
  attribute?: string;

  cooldown?: number;
  duration?: number;
  aimingSpeed?: number;
  gunDispersionModifier?: number;
  activateWithoutDamage?: boolean;
  targetOrder?: boolean;
  // A placeholder gun the ability fires, as `nation:gun`, and what it resolves to
  gun?: string;
  allowSwitchAfterKill?: boolean;
  allowNonDamagingHits?: boolean;
  startCooldown?: number;
  // ArmorMover: the armor states it switches to and from
  activateStates?: number;
  deactivateStates?: number;

  automatic?: boolean;
  keepSpoted?: boolean;
  breakTracks?: boolean;
  disableTracksCollisionDamage?: boolean;
  simpleMode?: boolean;

  shotEffect?: string;
  contusionChances?: string;
  modules?: string;
  damageFactors?: string;

  extrasMustBeStopped?: string;
  targetExtrasMustBeStopped?: string;
  conflictExtras?: string;
  effectExtraName?: string;
  clientEffectVariant?: string;

  piercingFactors?: RSN;
  visionRadiusPercentageBonus?: RSN;
  bonus?: RSN;
  enginePowerPercentageBonus?: RSN;
  bonusPercentage?: RSN;
  attributes?: RSN;
  respawnBoost?: RSN;
  maxHealthFactor?: RSN;

  bonusValues?: BonusValues;
  modulesHealthFactors?: ModulesHealthFactors;
  chancesToHit?: ChangesToHit;
  respawns?: Respawns;
  slowDebuff?: SlowDebuff;
};

type RSN = Record<string, number>;

type BonusValues = RSN & {
  chancesToHit?: ModuleConstants;
  modulesMaxHpFactors?: ModuleConstants;
  modulesMaxRegenHpFactors?: ModuleConstants;
  item?: RSN[];
};

interface ModuleConstants {
  modules: Record<string, number | number[]>;
}

interface ModulesHealthFactors {
  // Missing when the script leaves the factors empty
  modules?: RSN;
}

interface ChangesToHit {
  crew: number;
  modules: RSN;
}

interface Respawns {
  respawn: RSN;
}

interface SlowDebuff {
  item: SlowDebuffItem[];
}

interface SlowDebuffItem {
  duration: number;
  enginePowerFactor: RSN;
  speedLimitsFactor: RSN;
}
