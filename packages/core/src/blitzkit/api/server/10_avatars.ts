import {
  AvatarCategory,
  GalleryGrade,
  type AvatarDefinitions,
  type GalleryGroup,
  type GalleryItem,
} from "@blitzkit/protos";
import { AvatarDataProvider } from "../../../blitz/avatarDataProvider";
import { type StuffInfo } from "../../../blitz/baseStuff";
import { isWebpAnimated } from "../../isWebpAnimated";
import { Cache } from "../cache";
import { ServerBlitzKitAPI9 } from "./9_game";

// Base stuff's grade names; the game shows "unique" as Epic
const grades = new Map([
  ["common", GalleryGrade.GALLERY_GRADE_COMMON],
  ["rare", GalleryGrade.GALLERY_GRADE_RARE],
  ["unique", GalleryGrade.GALLERY_GRADE_EPIC],
  ["legendary", GalleryGrade.GALLERY_GRADE_LEGENDARY],
]);

// Header requests sent at once
const HEADER_BATCH = 2 ** 5;

export interface GalleryEntry {
  id: number;
  url: string;
  item: GalleryItem;
}

interface ChainGroup {
  id: number;
  group: GalleryGroup;
}

// TODO: consider file sizes of avatars.pb and backgrounds.pb
export abstract class ServerBlitzKitAPI10 extends ServerBlitzKitAPI9 {
  // The avatar screen's chains, tab by tab, one card each
  @Cache()
  async avatars() {
    const baseStuff = await this.baseStuff();
    const provider = new AvatarDataProvider(baseStuff);
    // A timed avatar shares its image with its permanent one or its other
    // durations, and comes later since its tab is last, so it merges into
    // them. Permanent avatars can share images too, like tiers of different
    // grades, and all stay
    const urls = new Set<string>();
    const chainGroups: ChainGroup[] = [];
    const entries: GalleryEntry[] = [];

    for (const chains of provider.categories.values()) {
      for (const chain of chains) {
        const chainEntries: GalleryEntry[] = [];

        for (const { info, params } of chain.avatars) {
          const url =
            params["player_avatar.image.gfx2"] ??
            params["player_avatar.image.gfx"];

          // Some point at images bundled with the client instead, like
          // "avatars/AvatarHudLeftGreen"
          if (!url?.startsWith("https://")) continue;

          if (
            chain.category === AvatarCategory.AVATAR_CATEGORY_TEMPORARY &&
            urls.has(url)
          ) {
            continue;
          }

          urls.add(url);

          const item = {
            ...this.galleryItem(info),
            category: chain.category,
          } satisfies GalleryItem;

          chainEntries.push({ id: Number(info.id), url, item });
        }

        const items = chainEntries.map(({ item }) => item);

        // The card shows the highest tier's title, the one the game shows
        // once the whole chain is received
        const title = items.findLast((item) => item.title !== undefined)?.title;

        // Untitled chains are leftovers, like the plain team colored avatars
        if (title === undefined) continue;

        // A chain is as new as its newest tier
        const id = Math.max(...chainEntries.map((entry) => entry.id));

        chainGroups.push({ id, group: { title, items } });
        entries.push(...chainEntries);
      }
    }

    await this.readAnimated(entries);

    // Newest first, like backgrounds, instead of the avatar screen's order
    const groups = chainGroups
      .sort((a, b) => b.id - a.id)
      .map(({ group }) => group);

    return { groups } satisfies AvatarDefinitions;
  }

  // The fields every gallery item shares, read off its info
  protected galleryItem(info: StuffInfo) {
    const grade =
      grades.get(info.grade as string) ?? GalleryGrade.GALLERY_GRADE_COMMON;

    const title = this.getOptionalString(info.titleString);
    const description = this.getOptionalString(info.descriptionString);
    const obtaining = this.getOptionalString(info.obtainingMethods);
    const sellPrices = info.sellPrices ?? {};
    const sell_prices = Object.entries(sellPrices).map(([name, amount]) => ({
      name,
      amount,
    }));

    return {
      name: info.name,
      title,
      grade,
      description,
      obtaining,
      sell_prices,
      // Read off the file by readAnimated
      animated: false,
    } satisfies GalleryItem;
  }

  // Base stuff leaves some string names empty instead of out
  protected getOptionalString(name: string | undefined) {
    if (name === undefined || name === "") return;

    return this.getString(name);
  }

  // Marks the entries whose main image moves. Only WebPs are checked: the CDN
  // serves no animated PNGs, and an animated PNG's acTL chunk can sit past
  // kilobytes of metadata. The CDN serves byte ranges, so only a WebP's header
  // is fetched
  protected async readAnimated(entries: GalleryEntry[]) {
    const webpEntries = entries.filter((entry) => entry.url.endsWith(".webp"));

    for (let index = 0; index < webpEntries.length; index += HEADER_BATCH) {
      await Promise.all(
        webpEntries.slice(index, index + HEADER_BATCH).map(async (entry) => {
          entry.item.animated = await isWebpAnimated(entry.url);
        }),
      );
    }
  }
}
