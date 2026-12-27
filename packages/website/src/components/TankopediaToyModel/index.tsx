import { LineBasicMaterial, MeshBasicMaterial, type Object3D } from "three";
import {
  TOY_MODEL_EDGE_THRESHOLD,
  TOY_MODEL_HIGHLIGHTED_OUTLINE_COLOR,
  TOY_MODEL_HIGHLIGHTED_SURFACE_COLOR,
  TOY_MODEL_OUTLINE_COLOR,
  TOY_MODEL_SURFACE_COLOR,
} from "../../config/toyModel";
import { jsxTree } from "../../core/blitzkit/jsxTree";

const surfaceMaterial = new MeshBasicMaterial({
  color: TOY_MODEL_SURFACE_COLOR,
  toneMapped: false,
});
const outlineMaterial = new LineBasicMaterial({
  color: TOY_MODEL_OUTLINE_COLOR,
  toneMapped: false,
});
const highlightedSurfaceMaterial = new MeshBasicMaterial({
  color: TOY_MODEL_HIGHLIGHTED_SURFACE_COLOR,
  toneMapped: false,
});
const highlightedOutlineMaterial = new LineBasicMaterial({
  color: TOY_MODEL_HIGHLIGHTED_OUTLINE_COLOR,
  toneMapped: false,
});

interface TankopediaToyModelProps {
  nodes: Object3D[];
  highlighted?: boolean;
}

// TODO: does this use batched meshes?
// Part of a tank's visual model, drawn flat with its edges outlined
export function TankopediaToyModel({
  nodes,
  highlighted = false,
}: TankopediaToyModelProps) {
  const surface = highlighted ? highlightedSurfaceMaterial : surfaceMaterial;
  const outline = highlighted ? highlightedOutlineMaterial : outlineMaterial;

  return nodes.map((node) =>
    jsxTree(node, {
      mesh(mesh, props, key) {
        return (
          <mesh key={key} {...props} material={surface}>
            <lineSegments material={outline}>
              <edgesGeometry args={[mesh.geometry, TOY_MODEL_EDGE_THRESHOLD]} />
            </lineSegments>
          </mesh>
        );
      },
    }),
  );
}
