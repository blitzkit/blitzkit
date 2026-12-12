import { memo, useMemo, useRef } from "react";
import { Group, Plane, Scene, Vector3, type Object3D } from "three";
import { type ArmorPlate, useArmorPlates } from "../../hooks/useArmorPlates";
import { useConsumable } from "../../hooks/useConsumable";
import { useDuelModels } from "../../hooks/useDuelModels";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useModelNodes } from "../../hooks/useModelNodes";
import { useTankTransform } from "../../hooks/useTankTransform";
import { toThreeVector } from "../../three/toThreeVector";
import {
  SpacedArmorSceneComponent,
  type ExternalModuleVariant,
} from "../SpacedArmorSceneComponent";
import { SpacedArmorSubExternal } from "../SpacedArmorSubExternal";
import { SpacedArmorSubPrimary } from "../SpacedArmorSubPrimary";
import { SpacedArmorSubSpaced } from "../SpacedArmorSubSpaced";

export enum ArmorType {
  Primary,
  Spaced,
  External,
}

interface SpacedArmorSceneProps {
  scene: Scene;
}

interface ArmorSectionProps {
  primary: ArmorPlate[];
  spaced: ArmorPlate[];
  scene: Scene;
}

function ArmorSection({ primary, spaced, scene }: ArmorSectionProps) {
  return (
    <>
      <SpacedArmorSubPrimary plates={primary} />
      <SpacedArmorSubSpaced plates={spaced} />

      {primary.map(({ node, thickness }) => (
        <SpacedArmorSceneComponent
          scene={scene}
          key={node.uuid}
          type={ArmorType.Primary}
          thickness={thickness}
          node={node}
        />
      ))}
      {spaced.map(({ node, thickness }) => (
        <SpacedArmorSceneComponent
          scene={scene}
          key={node.uuid}
          type={ArmorType.Spaced}
          thickness={thickness}
          node={node}
        />
      ))}
    </>
  );
}

interface ExternalSectionProps {
  nodes: Object3D[];
  thickness: number;
  variant: ExternalModuleVariant;
  clip?: Plane;
  scene: Scene;
}

function ExternalSection({
  nodes,
  thickness,
  variant,
  clip,
  scene,
}: ExternalSectionProps) {
  const plates = useMemo(
    () => nodes.map((node) => ({ node, thickness })),
    [nodes, thickness],
  );

  return (
    <>
      <SpacedArmorSubExternal
        plates={plates}
        thickness={thickness}
        clip={clip}
      />

      {nodes.map((node) => (
        <SpacedArmorSceneComponent
          scene={scene}
          key={node.uuid}
          type={ArmorType.External}
          thickness={thickness}
          variant={variant}
          node={node}
          clip={clip}
        />
      ))}
    </>
  );
}

export const SpacedArmorScene = memo<SpacedArmorSceneProps>(({ scene }) => {
  const turretContainer = useRef<Group>(null!);
  const gunContainer = useRef<Group>(null!);
  const protagonist = useDuelModules("protagonist");
  const models = useDuelModels("protagonist");
  const hullOrigin = toThreeVector(models.track.origin);
  const turretOrigin = toThreeVector(models.tank.turret_origin);
  const gunOrigin = toThreeVector(models.turret.gun_origin);
  const maskOrigin =
    models.gun.mask === undefined
      ? undefined
      : models.gun.mask + hullOrigin.y + turretOrigin.y + gunOrigin.y;
  const isDynamicArmorActive = useConsumable("protagonist", 73);
  const clip = useMemo(
    () =>
      maskOrigin === undefined
        ? undefined
        : new Plane(new Vector3(0, 0, -1), -maskOrigin),
    [maskOrigin],
  );

  const hiddenState = isDynamicArmorActive ? "state_00" : "state_01";
  const plates = useArmorPlates(hiddenState);
  const modelNodes = useModelNodes();
  const hasMask = Boolean(models.gun.mask);
  const trackNodes = useMemo(
    () => [...modelNodes.wheels, ...modelNodes.tracks],
    [modelNodes],
  );
  const gunNodes = useMemo(
    () => (hasMask ? [...modelNodes.gun, ...modelNodes.mask] : modelNodes.gun),
    [modelNodes, hasMask],
  );

  useTankTransform(
    protagonist.track,
    protagonist.turret,
    turretContainer,
    gunContainer,
  );

  return (
    <>
      <group position={hullOrigin}>
        <ArmorSection {...plates.hull} scene={scene} />
      </group>

      <ExternalSection
        nodes={trackNodes}
        thickness={models.track.thickness}
        variant="track"
        scene={scene}
      />

      <group ref={turretContainer}>
        <group position={hullOrigin}>
          <group position={turretOrigin}>
            <ArmorSection {...plates.turret} scene={scene} />
          </group>
        </group>

        <group ref={gunContainer}>
          <group position={hullOrigin}>
            <group position={turretOrigin.clone().add(gunOrigin)}>
              <ArmorSection {...plates.gun} scene={scene} />
            </group>
          </group>

          <ExternalSection
            nodes={gunNodes}
            thickness={models.gun.thickness}
            variant="gun"
            clip={clip}
            scene={scene}
          />
        </group>
      </group>
    </>
  );
});
