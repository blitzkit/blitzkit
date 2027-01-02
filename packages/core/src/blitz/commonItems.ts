import type { AbstractVFS } from "@blitzkit/vfs";

// Their folders in Data/XML/item_defs/vehicles/common
export enum CommonItemKind {
  Consumables = "consumables",
  Provisions = "provisions",
}

const ITEMS_PATTERN = /<items path="(.+)\.xml"\/>/g;

// Items no tank can mount, which only matter for their scripts
const PROTOTYPES = "prototypes";

function commonItemsPath(kind: CommonItemKind, name: string) {
  return `Data/XML/item_defs/vehicles/common/${kind}/${name}.xml`;
}

export function commonItemsListPath(kind: CommonItemKind) {
  return commonItemsPath(kind, "list");
}

// The files the list names, in the order that later ones override earlier ones
export async function listCommonItemPaths(
  vfs: AbstractVFS,
  kind: CommonItemKind,
  withPrototypes = false,
) {
  const list = await vfs.text(commonItemsListPath(kind));

  return [...list.matchAll(ITEMS_PATTERN)]
    .map((match) => match[1])
    .filter((name) => withPrototypes || name !== PROTOTYPES)
    .map((name) => commonItemsPath(kind, name));
}

export async function readCommonItems<Items extends object>(
  vfs: AbstractVFS,
  kind: CommonItemKind,
  withPrototypes = false,
) {
  const paths = await listCommonItemPaths(vfs, kind, withPrototypes);
  const items = {} as Items;

  for (const path of paths) {
    const { root } = await vfs.xml<{ root: Items }>(path);
    Object.assign(items, root);
  }

  return items;
}
