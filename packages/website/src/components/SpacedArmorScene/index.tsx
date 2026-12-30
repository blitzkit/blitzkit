import { memo, useMemo, useRef } from "react";
import { Group, Plane, Scene, Vector3, type Object3D } from "three";
import { type ArmorPlate, useArmorPlates } from "../../hooks/useArmorPlates";
import { useConsumable } from "../../hooks/useConsumable";
import { useDuelModels } from "../../hooks/useDuelModels";
import { resolveTankOrigins } from "../../tankopedia/resolveTankOrigins";
import { useDuelModules } from "../../hooks/useDuelModules";
import { useModelNodes } from "../../hooks/useModelNodes";
import { useTankTransform } from "../../hooks/useTankTransform";
import { DuelSide } from "../../types/duelSide";
import { ModuleKind } from "../../types/modules";
import { ArmorType } from "../../types/tankArmor";
import { SpacedArmorSceneComponent } from "../SpacedArmorSceneComponent";
import { SpacedArmorSubExternal } from "../SpacedArmorSubExternal";
import { SpacedArmorSubPrimary } from "../SpacedArmorSubPrimary";
import { SpacedArmorSubSpaced } from "../SpacedArmorSubSpaced";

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
  module: ModuleKind;
  clip?: Plane;
  scene: Scene;
}

function ExternalSection({
  nodes,
  thickness,
  module,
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
          type={ArmorType.Module}
          thickness={thickness}
          module={module}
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
  const protagonist = useDuelModules(DuelSide.Protagonist);
  const models = useDuelModels(DuelSide.Protagonist);
  const origins = resolveTankOrigins(models);
  const maskOrigin =
    models.gun.mask === undefined
      ? undefined
      : models.gun.mask + origins.pivot.y;
  const isDynamicArmorActive = useConsumable(DuelSide.Protagonist, 73);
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
      <group position={origins.hull}>
        <ArmorSection {...plates.hull} scene={scene} />
      </group>

      <ExternalSection
        nodes={trackNodes}
        thickness={models.track.thickness}
        module={ModuleKind.Track}
        scene={scene}
      />

      <group ref={turretContainer}>
        <group position={origins.hull}>
          <group position={origins.turret}>
            <ArmorSection {...plates.turret} scene={scene} />
          </group>
        </group>

        <group ref={gunContainer}>
          <group position={origins.hull}>
            <group position={origins.turret.clone().add(origins.gun)}>
              <ArmorSection {...plates.gun} scene={scene} />
            </group>
          </group>

          <ExternalSection
            nodes={gunNodes}
            thickness={models.gun.thickness}
            module={ModuleKind.Gun}
            clip={clip}
            scene={scene}
          />
        </group>
      </group>
    </>
  );
});
