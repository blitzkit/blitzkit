import { isExplosive, resolvePenetrationCoefficient } from "@blitzkit/core";
import { ShellType } from "@blitzkit/protos";
import { degToRad } from "three/src/math/MathUtils.js";
import { DEFAULT_EQUALIZER } from "../../config/equalizer";
import { getDuelModules } from "../../hooks/useDuelModules";
import { hasEquipment } from "../../hooks/useEquipment";
import { Tankopedia } from "../../stores/tankopedia";

const CALIBRATED_SHELLS_EQUIPMENT_ID = 103;
const ENHANCED_ARMOR_EQUIPMENT_ID = 110;
const ENHANCED_ARMOR_COEFFICIENT = 1.04;

/**
 * Everything SpacedArmorSceneComponent's shoot reads from the duel before it
 * walks the plates, for the GPU tracers. Angles are in radians.
 */
export interface ArmorShotParameters {
  shellType: ShellType;
  caliber: number;
  penetration: number;
  ricochet: number;
  normalization: number;
  damage: number;
  explosionRadius: number;
  thicknessCoefficient: number;
}

export function resolveArmorShotParameters() {
  const protagonist = getDuelModules("protagonist").tank;
  const antagonist = getDuelModules("antagonist").tank;
  const shell =
    Tankopedia.state.customShell ?? getDuelModules("antagonist").shell;
  const { equalize } = Tankopedia.state.environment;
  const protagonistEqualizer =
    (equalize ? protagonist.equalizer : undefined) ?? DEFAULT_EQUALIZER;
  const antagonistEqualizer =
    (equalize ? antagonist.equalizer : undefined) ?? DEFAULT_EQUALIZER;
  const hasCalibratedShells = hasEquipment(
    CALIBRATED_SHELLS_EQUIPMENT_ID,
    antagonist.equipment_preset,
    Tankopedia.state.antagonist.equipment,
  );
  const hasEnhancedArmor = hasEquipment(
    ENHANCED_ARMOR_EQUIPMENT_ID,
    protagonist.equipment_preset,
    Tankopedia.state.protagonist.equipment,
  );
  const penetrationCoefficient = resolvePenetrationCoefficient(
    hasCalibratedShells,
    equalize,
    shell.type,
    antagonistEqualizer,
  );
  const penetration = shell.penetration!.near * penetrationCoefficient;
  const ricochet = degToRad(isExplosive(shell.type) ? 90 : shell.ricochet!);
  const normalization = degToRad(shell.normalization ?? 0);
  const thicknessCoefficient =
    (hasEnhancedArmor ? ENHANCED_ARMOR_COEFFICIENT : 1) *
    protagonistEqualizer.armor;

  return {
    shellType: shell.type,
    caliber: shell.caliber,
    penetration,
    ricochet,
    normalization,
    damage: shell.armor_damage,
    // only HE shells have one, and only HE shells read it
    explosionRadius: shell.explosion_radius ?? 0,
    thicknessCoefficient,
  } satisfies ArmorShotParameters;
}
