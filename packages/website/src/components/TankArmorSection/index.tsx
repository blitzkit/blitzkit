import type { ThreeEvent } from "@react-three/fiber";
import { useCallback } from "react";
import type { Plane, Vector3 } from "three";
import type { ArmorPlate, SectionPlates } from "../../hooks/useArmorPlates";
import { Tankopedia } from "../../stores/tankopedia";
import type { TankModule } from "../../types/modules";
import {
  ArmorType,
  TankArmorLayer,
  TankArmorPlateStyle,
  type TankArmorDisplay,
  type ThicknessRange,
} from "../../types/tankArmor";
import { TankArmorGhostPlate } from "../TankArmorGhostPlate";
import { TankArmorModule } from "../TankArmorModule";
import { TankArmorPlate } from "../TankArmorPlate";

interface TankArmorSectionProps {
  config: TankArmorDisplay;
  thicknessRange: ThicknessRange;
  thicknessCoefficient: number;
  plates: SectionPlates;
  platesOrigin: Vector3;
  modules: TankModule[];
  // cuts the gun off behind its mask
  clip?: Plane;
  onPointerDown: (event: ThreeEvent<PointerEvent>) => void;
}

// the plates and modules of a hull, turret or gun
export function TankArmorSection({
  config,
  thicknessRange,
  thicknessCoefficient,
  plates,
  platesOrigin,
  modules,
  clip,
  onPointerDown,
}: TankArmorSectionProps) {
  const armorLayers = Tankopedia.use((state) => state.armorLayers);

  const showPrimary =
    !config.adheresToToggledLayers || armorLayers[TankArmorLayer.Primary];
  const showSpaced =
    !config.adheresToToggledLayers || armorLayers[TankArmorLayer.Spaced];
  const showModules =
    !config.adheresToToggledLayers || armorLayers[TankArmorLayer.Module];

  const renderPlate = useCallback(
    (
      type: Exclude<ArmorType, ArmorType.Module>,
      { node, thickness }: ArmorPlate,
    ) => {
      switch (config.armorPlateStyle.style) {
        case TankArmorPlateStyle.Thickness:
          return (
            <TankArmorPlate
              key={node.uuid}
              config={config.armorPlateStyle}
              type={type}
              node={node}
              thickness={thickness * thicknessCoefficient}
              thicknessRange={thicknessRange}
            />
          );

        case TankArmorPlateStyle.Ghost:
          return (
            <TankArmorGhostPlate
              key={node.uuid}
              config={config.armorPlateStyle}
              node={node}
            />
          );
      }
    },
    [config, thicknessRange, thicknessCoefficient],
  );

  const handlePlatesPointerDown = useCallback(
    (event: ThreeEvent<PointerEvent>) => {
      // the drag goes on to the module seen through a ghost plate
      if (
        config.armorPlateStyle.style === TankArmorPlateStyle.Ghost &&
        event.intersections.some(
          ({ object }) => object.userData.type === ArmorType.Module,
        )
      ) {
        return;
      }

      onPointerDown(event);
    },
    [config, onPointerDown],
  );

  return (
    <>
      <group position={platesOrigin} onPointerDown={handlePlatesPointerDown}>
        {showPrimary &&
          plates.primary.map((plate) => renderPlate(ArmorType.Primary, plate))}

        {showSpaced &&
          plates.spaced.map((plate) => renderPlate(ArmorType.Spaced, plate))}
      </group>

      <group onPointerDown={onPointerDown}>
        {showModules &&
          modules.map((module) => (
            <TankArmorModule
              {...config.modules}
              {...module}
              key={module.id}
              thicknessCoefficient={thicknessCoefficient}
              clip={clip}
            />
          ))}
      </group>
    </>
  );
}
