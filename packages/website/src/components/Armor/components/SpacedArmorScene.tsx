import { memo, useMemo, useRef } from "react";
import { Group, Plane, Scene, Vector3, type Object3D } from "three";
import { correctZYTuple } from "../../../core/blitz/correctZYTuple";
import { type ArmorPlate, useArmorPlates } from "../../../hooks/useArmorPlates";
import { useModelNodes } from "../../../hooks/useModelNodes";
import { useTankModelDefinition } from "../../../hooks/useTankModelDefinition";
import { useTankTransform } from "../../../hooks/useTankTransform";
import { Duel } from "../../../stores/duel";
import { ModelTankWrapper } from "./ModelTankWrapper";
import {
  SpacedArmorSceneComponent,
  type ExternalModuleVariant,
} from "./SpacedArmorSceneComponent";
import { SpacedArmorSubExternal } from "./SpacedArmorSceneComponent/components/SpacedArmorSubExternal";
import { SpacedArmorSubPrimary } from "./SpacedArmorSceneComponent/components/SpacedArmorSubPrimary";
import { SpacedArmorSubSpaced } from "./SpacedArmorSceneComponent/components/SpacedArmorSubSpaced";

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
  const wrapper = useRef<Group>(null);
  const turretContainer = useRef<Group>(null!);
  const gunContainer = useRef<Group>(null!);
  const track = Duel.use((state) => state.protagonist.track);
  const turret = Duel.use((state) => state.protagonist.turret);
  const gun = Duel.use((state) => state.protagonist.gun);
  const tankModelDefinition = useTankModelDefinition();
  const trackModelDefinition = tankModelDefinition.tracks[track.id];
  const turretModelDefinition = tankModelDefinition.turrets[turret.id];
  const gunModelDefinition = turretModelDefinition.guns[gun.id];
  const hullOrigin = correctZYTuple(trackModelDefinition.origin!);
  const turretOrigin = correctZYTuple(tankModelDefinition.turret_origin!);
  const gunOrigin = correctZYTuple(turretModelDefinition.gun_origin!);
  const maskOrigin =
    gunModelDefinition.mask === undefined
      ? undefined
      : gunModelDefinition.mask + hullOrigin.y + turretOrigin.y + gunOrigin.y;
  const isDynamicArmorActive = Duel.use((state) =>
    state.protagonist.consumables.includes(73),
  );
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
  const hasMask = Boolean(gunModelDefinition.mask);
  const trackNodes = useMemo(
    () => [...modelNodes.wheels, ...modelNodes.tracks],
    [modelNodes],
  );
  const gunNodes = useMemo(
    () => (hasMask ? [...modelNodes.gun, ...modelNodes.mask] : modelNodes.gun),
    [modelNodes, hasMask],
  );

  useTankTransform(track, turret, turretContainer, gunContainer);

  return (
    <ModelTankWrapper ref={wrapper}>
      <group position={hullOrigin}>
        <ArmorSection {...plates.hull} scene={scene} />
      </group>

      <ExternalSection
        nodes={trackNodes}
        thickness={trackModelDefinition.thickness}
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
            thickness={gunModelDefinition.thickness}
            variant="gun"
            clip={clip}
            scene={scene}
          />
        </group>
      </group>
    </ModelTankWrapper>
  );
});
