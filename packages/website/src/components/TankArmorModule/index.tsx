import type { ThreeEvent } from "@react-three/fiber";
import { useCallback, useMemo } from "react";
import {
  DoubleSide,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Plane,
} from "three";
import { EXTERNAL_MODULE_KINDS, MODULE_COLORS } from "../../config/modules";
import { TANK_ARMOR_POLYGON_OFFSET } from "../../config/tankArmor";
import { radixColorStep } from "../../core/blitzkit/radixColorStep";
import { discardClippingPlane } from "../../core/three/discardClippingPlane";
import { topCenter } from "../../core/three/topCenter";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useTransitionOpacity } from "../../hooks/useTransitionOpacity";
import { Tankopedia } from "../../stores/tankopedia";
import { DuelSide } from "../../types/duelSide";
import { ModuleKind, type TankModule } from "../../types/modules";
import { ArmorType, type TankArmorModules } from "../../types/tankArmor";
import { TankArmorOutline } from "../TankArmorOutline";

interface TankArmorModuleProps extends TankArmorModules, TankModule {
  thicknessCoefficient: number;
  clip?: Plane;
}

export function TankArmorModule({
  lit,
  editable,
  opacity,
  outline,
  name,
  kind,
  geometry,
  matrix,
  thicknessCoefficient,
  clip,
}: TankArmorModuleProps) {
  const models = useDuelModels(DuelSide.Protagonist);

  const isTransparent = opacity < 1;
  const isExternal = EXTERNAL_MODULE_KINDS.has(kind);
  // both tracks, or all parts of the gun, are selected together
  const isShown = Tankopedia.use(
    ({ highlightArmor }) =>
      highlightArmor === undefined ||
      (highlightArmor.module === kind &&
        (isExternal || highlightArmor.name === name)),
  );

  const { scale } = MODULE_COLORS.get(kind)!;
  const color = radixColorStep(scale, 9);

  const material = useMemo(() => {
    const ModuleMaterial = lit ? MeshStandardMaterial : MeshBasicMaterial;

    return new ModuleMaterial({
      ...TANK_ARMOR_POLYGON_OFFSET,

      color,
      side: DoubleSide,
      transparent: isTransparent,
      forceSinglePass: true,
      clippingPlanes: clip === undefined ? null : [clip],
    });
  }, [color, clip, lit, isTransparent]);

  useTransitionOpacity(material, opacity);

  let thickness: number | undefined;

  switch (kind) {
    case ModuleKind.Track:
      thickness = models.track.thickness * thicknessCoefficient;

      break;

    case ModuleKind.Gun:
      thickness = models.gun.thickness * thicknessCoefficient;

      break;
  }

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      if (event.delta > 0) return;
      if (discardClippingPlane(event.object, event.point)) return;

      event.stopPropagation();

      const point = topCenter(event.object);
      const editingPlate =
        editable && thickness !== undefined && Tankopedia.state.editStatic;

      Tankopedia.mutate((draft) => {
        draft.highlightArmor = {
          type: ArmorType.Module,
          name,
          point,
          color: radixColorStep(scale, 11),
          editingPlate,
          module: kind,
          thickness,
        };
      });
    },
    [name, kind, scale, thickness, editable],
  );

  return (
    <mesh
      geometry={geometry}
      material={material}
      matrix={matrix}
      matrixAutoUpdate={false}
      visible={isShown}
      userData={{ type: ArmorType.Module }}
      onClick={handleClick}
    >
      <TankArmorOutline
        {...outline}
        geometry={geometry}
        color={color}
        clip={clip}
      />
    </mesh>
  );
}
