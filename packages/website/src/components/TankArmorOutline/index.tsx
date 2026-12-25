import { noop } from "lodash-es";
import { useMemo } from "react";
import {
  Color,
  LineBasicMaterial,
  type BufferGeometry,
  type ColorRepresentation,
  type Plane,
} from "three";
import { TANK_ARMOR_EDGE_ANGLE } from "../../config/tankArmor";
import { useTransitionOpacity } from "../../hooks/useTransitionOpacity";
import type { TankArmorOutlineStyle } from "../../types/tankArmor";

interface TankArmorOutlineProps extends TankArmorOutlineStyle {
  geometry: BufferGeometry;
  // of the surface being outlined
  color: ColorRepresentation;
  clip?: Plane;
  visible?: boolean;
}

export function TankArmorOutline({
  geometry,
  color,
  brightness,
  opacity,
  clip,
  visible = true,
}: TankArmorOutlineProps) {
  const material = useMemo(() => {
    const outlineColor = new Color(color).multiplyScalar(brightness);

    return new LineBasicMaterial({
      color: outlineColor,
      transparent: true,
      clippingPlanes: clip === undefined ? null : [clip],
    });
  }, [color, brightness, clip]);

  useTransitionOpacity(material, opacity);

  return (
    // three counts a pointer within a meter of a line as a hit, which would
    // catch clicks and drags in the empty space around the tank
    <lineSegments visible={visible} material={material} raycast={noop}>
      <edgesGeometry args={[geometry, TANK_ARMOR_EDGE_ANGLE]} />
    </lineSegments>
  );
}
