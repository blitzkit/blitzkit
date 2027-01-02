import {
  type AugmentAttribute,
  type AugmentNode,
  AugmentNodeType,
  type AugmentProgression,
  type AugmentRequirement,
  type I18nString,
} from "@blitzkit/protos";
import type { AbstractVFS } from "@blitzkit/vfs";
import { AUGMENT_NODE_TYPES } from "../config/augmentNodeTypes";
import type { AugmentAttributeDefinitions } from "../types/augmentAttributeDefinitions";
import type {
  UpgradeAttributesXml,
  UpgradeProgressionXml,
  UpgradeProgressionXmlGroup,
  UpgradeProgressionXmlNode,
} from "../types/upgradeProgressionXml";
import { vehicleDefinitionsPath } from "./vehicleFiles";

export const AUGMENT_ATTRIBUTES_PATH =
  "Data/XML/item_defs/vehicles/common/tank_upgrade_attributes.xml";

// Empty for builds from before augments, which don't have the file
export async function readAugmentAttributes(vfs: AbstractVFS) {
  const definitions: AugmentAttributeDefinitions = new Map();
  const resolved = await vfs.resolve(AUGMENT_ATTRIBUTES_PATH);

  if (resolved === null) return definitions;

  const { root } = await vfs.xmlWithAttributes<UpgradeAttributesXml>(
    AUGMENT_ATTRIBUTES_PATH,
  );

  for (const { attributeName, icon, title } of root.attributes.attribute) {
    definitions.set(attributeName, { icon, title });
  }

  return definitions;
}

export async function readUpgradeProgression(
  vfs: AbstractVFS,
  nation: string,
  tankKey: string,
) {
  const path = vehicleDefinitionsPath(nation, tankKey);
  const { root } = await vfs.xmlWithAttributes<{
    root: { upgradeProgression: UpgradeProgressionXml };
  }>(path);

  return root.upgradeProgression;
}

export function createAugmentProgression(
  xml: UpgradeProgressionXml,
  attributes: AugmentAttributeDefinitions,
  getString: (name: string) => I18nString,
) {
  const nodes = xml.nodes.node.map((node) =>
    createNode(node, attributes, getString),
  );
  const groups = xml.alternativeMechanicGroups?.alternativeMechanicGroup ?? [];

  if (groups.length > 1) {
    throw new Error("Upgrade progression with more than one alternative group");
  }

  const group = groups.at(0);
  const grouped = new Set(group?.alternativeNodes.node);

  for (const node of nodes) {
    if (isAlternative(node) && !grouped.has(node.tech_name)) {
      throw new Error(
        `Alternative upgrade ${node.tech_name} belongs to no group`,
      );
    }
  }

  return {
    rows: xml.matrix.rows,
    columns: xml.matrix.columns,
    nodes: nodes.filter((node) => !isAlternative(node)),
    group:
      group === undefined ? undefined : createGroup(group, nodes, getString),
  } satisfies AugmentProgression;
}

function isAlternative(node: AugmentNode) {
  return node.type === AugmentNodeType.AUGMENT_NODE_TYPE_ALTERNATIVE;
}

function createNode(
  node: UpgradeProgressionXmlNode,
  definitions: AugmentAttributeDefinitions,
  getString: (name: string) => I18nString,
) {
  const attributes = [node.attributes ?? []]
    .flat()
    .flatMap(({ attribute }) => attribute)
    .map(({ attributeName, value }) => {
      const definition = definitions.get(attributeName);
      let title: I18nString | undefined;

      if (definition?.title !== undefined) title = getString(definition.title);

      return {
        name: attributeName,
        value: Number(value),
        icon: iconName(definition?.icon),
        title,
      } satisfies AugmentAttribute;
    });
  let name: I18nString | undefined;

  if (node.displayName !== undefined) name = getString(node.displayName);

  return {
    id: node.id,
    tech_name: node.techName,
    type: AUGMENT_NODE_TYPES[node.nodeType],
    xp_cost: node.xpCost ?? 0,
    position:
      node.gridPosition === undefined
        ? undefined
        : { x: node.gridPosition.column, y: node.gridPosition.row },
    requires: createRequirements(node.requiredNodes),
    attributes,
    name,
  } satisfies AugmentNode;
}

function createGroup(
  group: UpgradeProgressionXmlGroup,
  nodes: AugmentNode[],
  getString: (name: string) => I18nString,
) {
  const byTechName = new Map(nodes.map((node) => [node.tech_name, node]));
  const alternatives = group.alternativeNodes.node.map((techName) => {
    if (!byTechName.has(techName)) {
      throw new Error(`Unknown alternative upgrade ${techName}`);
    }

    return byTechName.get(techName)!;
  });

  return {
    tech_name: group.techName,
    name: getString(group.displayName),
    description: getString(group.description),
    icon: iconName(group.icon),
    xp_cost: group.xpCost,
    position: { x: group.gridPosition.column, y: group.gridPosition.row },
    requires: createRequirements(group.requiredNodes),
    alternatives,
  } satisfies AugmentProgression["group"];
}

function createRequirements(
  required: UpgradeProgressionXmlNode["requiredNodes"],
) {
  if (required === undefined || required === "") return [];

  return required.node.map((requirement) => {
    if (typeof requirement === "string") {
      return {
        tech_name: requirement,
        vertical_first: false,
      } satisfies AugmentRequirement;
    }

    return {
      tech_name: requirement["#text"],
      vertical_first: requirement["@_verticalFirst"] === "true",
    } satisfies AugmentRequirement;
  });
}

function iconName(path?: string) {
  return path?.split("/").at(-1);
}
