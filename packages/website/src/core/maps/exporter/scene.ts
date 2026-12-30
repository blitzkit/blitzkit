import type { Hierarchy } from "@blitzkit/core";
import type { Node, Scene } from "@gltf-transform/core";
import { times } from "lodash-es";
import {
  MapBillboardType,
  type MapNodeExtras,
  type MapVisibility,
  type MapWind,
} from "../extras";
import type { Animator, Skeleton } from "./animation";
import { addExtras, type MapContext } from "./context";
import {
  findComponent,
  hierarchyComponents,
  type MapComponent,
} from "./hierarchy";
import { MapObjectKind, type MaterialResolver } from "./materials";
import { createBatchPrimitive, hasNormals } from "./primitive";
import type { MapScript, StateSwitch } from "./script";
import { treeLight } from "./treeLight";

const RENDER_OBJECT_VISIBLE_FLAG = 1 << 0;
const OMIT_NODES = /^(MapBorder|smoke|entity_grass)/i;
const COLLISION_ONLY_NODES =
  /^(blocking_volume|invisiblewall|bld_00_colisionfix)/i;
const BLOCKING_COLLISION_TYPES = new Set([3, 4, 6, 7]);

export interface Terrain {
  node: Node;
  renderObject: Record<string, any>;
}

interface States {
  switcher: MapComponent;
  switches: StateSwitch[];
}

export function buildScene(
  context: MapContext,
  materials: MaterialResolver,
  animator: Animator,
  { animationStarts, stateSwitches }: MapScript,
  root: Scene | Node,
) {
  const { document, scg } = context;
  const terrains: Terrain[] = [];
  const effectJoints = new Map<Hierarchy, Node>();

  function addRenderObject(
    hierarchy: Hierarchy,
    node: Node,
    renderObject: Record<string, any>,
    lodNode: (lodIndex: number) => Node,
    hasLods: boolean,
    collisionType: number | undefined,
    stateControlled: boolean,
    skeleton: Skeleton | undefined,
  ) {
    const collisionOnly = COLLISION_ONLY_NODES.test(hierarchy.name);

    if (renderObject["##name"] === "BillboardRenderObject") {
      const billboard: MapBillboardType =
        renderObject["billboardrenderobject.billboardType"];

      switch (billboard) {
        case MapBillboardType.Cylindrical: {
          addExtras(node, { billboard } satisfies MapNodeExtras);
          break;
        }

        default: {
          throw new Error(`Unported billboard type: ${billboard}`);
        }
      }
    }

    times(renderObject["ro.batchCount"] ?? 0, (batchIndex): void => {
      const lodIndex = renderObject[`rb${batchIndex}.lodIndex`];

      if (lodIndex > 0 && !hasLods) return;
      if (renderObject["##name"] === "WaterRenderObject" && batchIndex > 0) {
        return;
      }

      const batchKey = batchIndex.toString().padStart(4, "0");
      const batch = renderObject["ro.batches"][batchKey];
      const polygonGroup = scg.get(batch["rb.datasource"]);
      let kind = MapObjectKind.Scenery;

      if (renderObject["##name"] === "BillboardRenderObject") {
        kind = MapObjectKind.Billboard;
      } else if (
        renderObject["##name"] === "SpeedTreeObject" ||
        (polygonGroup !== undefined && !hasNormals(polygonGroup))
      ) {
        kind = MapObjectKind.Tree;
      }

      if (
        !collisionOnly &&
        !stateControlled &&
        !(renderObject["ro.flags"] & RENDER_OBJECT_VISIBLE_FLAG)
      ) {
        return;
      }

      const blocking =
        lodIndex <= 0 &&
        (collisionOnly ||
          (collisionType !== undefined &&
            BLOCKING_COLLISION_TYPES.has(collisionType)));
      const resolved = collisionOnly
        ? blocking
          ? materials.resolveCollision()
          : undefined
        : (materials.resolve(batch["rb.nmatname"], kind) ??
          (blocking ? materials.resolveCollision() : undefined));

      if (!resolved || !polygonGroup) return;

      const built = createBatchPrimitive(
        context,
        polygonGroup,
        resolved,
        renderObject,
        batchIndex,
        skeleton?.skin,
      );

      if (!built) return;

      const meshNode = document
        .createNode(batchKey)
        .setMesh(document.createMesh().addPrimitive(built.primitive));

      if (built.skinned) meshNode.setSkin(skeleton!.skin);

      if (kind === MapObjectKind.Tree) {
        const light = treeLight(
          resolved.effective,
          renderObject["sto.SHCoeff"],
        );

        if (light !== null) {
          addExtras(meshNode, { light } satisfies MapNodeExtras);
        }
      }

      lodNode(lodIndex).addChild(meshNode);
    });

    if (renderObject.hmap) terrains.push({ node, renderObject });
  }

  function addHierarchies(
    hierarchies: Hierarchy[],
    parent: Scene | Node,
    inheritedCollision?: number,
    stateControlled = false,
    states?: States,
    parentSkeleton?: Skeleton,
  ) {
    hierarchies.forEach((hierarchy) => {
      if (OMIT_NODES.test(hierarchy.name)) return;

      const node = document.createNode(hierarchy.name);
      const stateIndex = states
        ? times(states.switcher["ssc.statesCount"]).find(
            (index) => states.switcher[`ssc.state${index}`] === hierarchy.name,
          )
        : undefined;

      if (states && stateIndex !== undefined) {
        addExtras(node, {
          visibility: {
            initial: stateIndex === states.switcher["ssc.activeState"],
            changes: states.switches.map(([time, active]) => [
              time,
              stateIndex === active,
            ]),
          } satisfies MapVisibility,
        });
      }

      const components = hierarchyComponents(hierarchy);
      const jointUid: string | undefined = findComponent(
        components,
        "ParticleEffectComponent",
      )?.["pe.attachementToJoint"];

      // TODO: port skeletons that nothing moves, which leave these where they are
      if (jointUid !== undefined && parentSkeleton !== undefined) {
        const joint = parentSkeleton.joints.get(jointUid);

        if (joint === undefined) throw new Error(`Missing joint ${jointUid}`);

        effectJoints.set(hierarchy, joint);
      }

      const lodComponent = findComponent(components, "LodComponent");
      const lodNodes = new Map<number, Node>();
      const collisionComponent = findComponent(
        components,
        "CollisionTypeComponent",
      );
      const collisionType: number | undefined =
        collisionComponent?.CollisionType ?? inheritedCollision;

      if (collisionComponent) addExtras(node, { collision: collisionType });

      const baseCircleDistance: number | undefined = findComponent(
        components,
        "CustomPropertiesComponent",
      )?.["cpc.properties.archive"]?.baseCircleDist;

      if (baseCircleDistance !== undefined) {
        addExtras(node, { baseCircleDistance } satisfies MapNodeExtras);
      }

      function lodNode(lodIndex: number) {
        if (lodIndex < 0 || !lodComponent) return node;
        if (!lodNodes.has(lodIndex)) {
          const child = document
            .createNode(`LOD${lodIndex}`)
            .setExtras({ lod: lodIndex });

          lodNodes.set(lodIndex, child);
          node.addChild(child);
        }

        return lodNodes.get(lodIndex)!;
      }

      const skeletonComponent = findComponent(components, "SkeletonComponent");
      const motionComponent = findComponent(components, "MotionComponent");
      const skeleton =
        skeletonComponent && motionComponent
          ? animator.createSkeleton(
              node,
              hierarchy,
              skeletonComponent,
              motionComponent,
              animationStarts.get(hierarchy),
            )
          : undefined;
      const speedTreeComponent = findComponent(
        components,
        "SpeedTreeComponent",
      );

      if (speedTreeComponent) {
        addExtras(node, {
          wind: {
            leafAmplitude: speedTreeComponent["stc.leafsOscillationAmplitude"],
            leafSpeed: speedTreeComponent["stc.leafsOscillationSpeed"],
            trunkAmplitude: speedTreeComponent["stc.trunkOscillationAmplitude"],
            trunkSpring: speedTreeComponent["stc.trunkOscillationSpring"],
            trunkDamping: speedTreeComponent["stc.trunkOscillationDamping"],
          } satisfies MapWind,
        });
      }

      if (lodComponent) {
        const distances = lodComponent["lc.loddist"];

        addExtras(node, {
          lodDistances: times(4, (index) =>
            Math.min(distances[`distance${index}`], Number.MAX_VALUE),
          ),
        });
      }

      components.forEach((component) => {
        switch (component["comp.typename"]) {
          case "TransformComponent": {
            node.setTranslation(component["tc.localTranslation"]);
            node.setRotation(component["tc.localRotation"]);
            node.setScale(component["tc.localScale"]);
            break;
          }

          case "RenderComponent": {
            addRenderObject(
              hierarchy,
              node,
              component["rc.renderObj"],
              lodNode,
              !!lodComponent,
              collisionType,
              stateControlled,
              skeleton,
            );
            break;
          }

          case "AnimationComponent": {
            const start = animationStarts.get(hierarchy);

            if (start) animator.addKeyframes(node, component, start);

            break;
          }
        }
      });

      const switcher = findComponent(components, "StateSwitcherComponent");
      const switches = stateSwitches.get(hierarchy);

      if (hierarchy["#hierarchy"]) {
        addHierarchies(
          hierarchy["#hierarchy"],
          node,
          collisionType,
          stateControlled || !!(switcher && switches),
          switcher && switches ? { switcher, switches } : undefined,
          skeleton,
        );
      }

      parent.addChild(node);
    });
  }

  addHierarchies(context.sc2["#hierarchy"], root);

  return { terrains, effectJoints };
}
