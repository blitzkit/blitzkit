import type { ThreeEvent } from "@react-three/fiber";
import { useCallback, useMemo } from "react";
import { Mesh, MeshStandardMaterial, type Object3D } from "three";
import { jsxTree } from "../../core/blitzkit/jsxTree";
import { Tankopedia } from "../../stores/tankopedia";
import type { TankArmorGhostPlates } from "../../types/tankArmor";
import { TankArmorOutline } from "../TankArmorOutline";

interface TankArmorGhostPlateProps {
  config: TankArmorGhostPlates;
  node: Object3D;
}

export function TankArmorGhostPlate({
  config,
  node,
}: TankArmorGhostPlateProps) {
  const material = useMemo(
    () =>
      new MeshStandardMaterial({
        color: config.color,
        transparent: true,
        opacity: config.opacity,
        depthWrite: false,
      }),
    [config.color, config.opacity],
  );

  // the click still goes on to any module behind, which then selects itself
  const handleClick = useCallback((event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 0) return;

    Tankopedia.mutate((draft) => {
      draft.highlightArmor = undefined;
    });
  }, []);

  return (
    <>
      {jsxTree(node, {
        mesh(_, props, key) {
          return (
            <mesh
              key={key}
              {...props}
              material={material}
              onClick={handleClick}
            />
          );
        },
      })}

      {node instanceof Mesh && (
        <TankArmorOutline
          {...config.outline}
          geometry={node.geometry}
          color={config.color}
        />
      )}
    </>
  );
}
