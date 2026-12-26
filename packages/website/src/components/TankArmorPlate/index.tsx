import type { ThreeEvent } from "@react-three/fiber";
import { useCallback, useMemo } from "react";
import {
  DoubleSide,
  FrontSide,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
} from "three";
import {
  PRIMARY_ARMOR_COLORS,
  SPACED_ARMOR_COLORS,
  TANK_ARMOR_POLYGON_OFFSET,
} from "../../config/tankArmor";
import { armorColor } from "../../core/blitzkit/armorColor";
import { jsxTree } from "../../core/blitzkit/jsxTree";
import { topCenter } from "../../core/three/topCenter";
import { useTransitionOpacity } from "../../hooks/useTransitionOpacity";
import { Tankopedia } from "../../stores/tankopedia";
import {
  ArmorType,
  type TankArmorThicknessPlates,
  type ThicknessRange,
} from "../../types/tankArmor";
import { TankArmorOutline } from "../TankArmorOutline";

interface TankArmorPlateProps {
  config: TankArmorThicknessPlates;
  type: Exclude<ArmorType, ArmorType.Module>;
  node: Object3D;
  thickness: number;
  thicknessRange: ThicknessRange;
}

export function TankArmorPlate({
  config,
  type,
  node,
  thickness,
  thicknessRange,
}: TankArmorPlateProps) {
  const { name } = node;
  const selectedName = Tankopedia.use((state) => state.highlightArmor?.name);
  const isSelected = selectedName === name;
  const isShown = selectedName === undefined || isSelected;

  const x = thickness / thicknessRange.value;

  const color = useMemo(() => {
    switch (type) {
      case ArmorType.Primary:
        return armorColor(PRIMARY_ARMOR_COLORS, x);

      case ArmorType.Spaced:
        return armorColor(SPACED_ARMOR_COLORS, x);
    }
  }, [type, x]);
  const surfaceMaterial = useMemo(
    () =>
      new MeshBasicMaterial({
        ...TANK_ARMOR_POLYGON_OFFSET,

        color,
        side: isSelected ? DoubleSide : FrontSide,
        transparent: true,
        forceSinglePass: true,
      }),
    [color, isSelected],
  );

  useTransitionOpacity(surfaceMaterial, config.opacity);

  const handleClick = useCallback(
    (event: ThreeEvent<MouseEvent>) => {
      if (event.delta > 0) return;

      event.stopPropagation();

      const point = topCenter(event.object);

      Tankopedia.mutate((draft) => {
        draft.highlightArmor = {
          type,
          name,
          point,
          editingPlate: draft.editStatic,
          thickness,
          color: `#${color.getHexString()}`,
        };
      });
    },
    [name, type, thickness, color],
  );

  return (
    <>
      {jsxTree(node, {
        mesh(_, props, key) {
          return (
            <mesh
              {...props}
              key={key}
              visible={isShown}
              material={surfaceMaterial}
              onClick={handleClick}
            />
          );
        },
      })}

      {node instanceof Mesh && (
        <TankArmorOutline
          {...config.outline}
          geometry={node.geometry}
          color={color}
          visible={isShown}
        />
      )}
    </>
  );
}
