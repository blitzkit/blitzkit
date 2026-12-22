import type { UpgradeAttributesXml } from "@blitzkit/core/src/types/upgradeProgressionXml";
import { createClientVFS } from "@blitzkit/vfs";

const XML = "Data/XML/item_defs/vehicles/common/tank_upgrade_attributes.xml";
const PROTO = "../protos/src/cooked/augment_attribute_name.proto";
const MAP = "../core/src/cooked/augmentAttributeNames.ts";

const XML_PREFIX = /^ATTRIBUTE_NAME_/;

function enumValue(name: string) {
  return `AUGMENT_ATTRIBUTE_NAME_${name.replace(XML_PREFIX, "")}`;
}

function createProto(names: string[]) {
  let proto = 'syntax = "proto3";\n\n';

  proto += "package blitzkit;\n\n";
  proto += "enum AugmentAttributeName {\n";
  // Proto enums need a zero value, even when the client has no augments
  proto += `  ${enumValue("UNSPECIFIED")} = 0;\n`;

  names.forEach((name, index) => {
    proto += `  ${enumValue(name)} = ${index + 1};\n`;
  });

  proto += "}\n";

  return proto;
}

function createMap(names: string[]) {
  let map = 'import { AugmentAttributeName } from "@blitzkit/protos";\n\n';

  map += "export const AUGMENT_ATTRIBUTE_NAMES = new Map([\n";

  for (const name of names) {
    map += `  ["${name}", AugmentAttributeName.${enumValue(name)}],\n`;
  }

  map += "]);\n";

  return map;
}

async function readClientNames() {
  // A fresh setup and some workflows have no client
  if (import.meta.env.CLIENT_PROVIDER === undefined) {
    console.log("No client provider, cooking no augment attributes");

    return [];
  }

  using vfs = await createClientVFS();

  if ((await vfs.resolve(XML)) === null) {
    console.log("No augments in client, cooking no augment attributes");

    return [];
  }

  const { root } = await vfs.xmlWithAttributes<UpgradeAttributesXml>(XML);

  return root.attributes.attribute.map(({ attributeName }) => attributeName);
}

const names = await readClientNames();
const proto = createProto(names);
const map = createMap(names);

await Bun.write(PROTO, proto);
await Bun.write(MAP, map);

console.log(`Cooked ${names.length} augment attributes`);
