import type { BackgroundDefinitions, GalleryGroup } from "@blitzkit/protos";
import {
  StuffType,
  type ProfileBackgroundParams,
} from "../../../blitz/baseStuff";
import { Cache } from "../cache";
import { ServerBlitzKitAPI10, type GalleryEntry } from "./10_avatars";

interface BackgroundEntry extends GalleryEntry {
  group: GalleryGroup;
}

export abstract class ServerBlitzKitAPI11 extends ServerBlitzKitAPI10 {
  @Cache()
  async backgrounds() {
    const baseStuff = await this.baseStuff();
    // Keyed by the full image, so duplicate items merge
    const entries = new Map<string, BackgroundEntry>();

    for (const [info, raw] of Object.values(baseStuff)) {
      if (info.type !== StuffType.ProfileBackground) continue;

      const title = this.getOptionalString(info.titleString);

      if (title === undefined) continue;

      const params = raw as ProfileBackgroundParams;
      const url =
        params["profile_background.backgroundFullScreen.gfx2"] ??
        params["profile_background.backgroundFullScreen.gfx"];
      const battleUrl =
        params["profile_background.background.gfx2"] ??
        params["profile_background.background.gfx"];

      // Some point at images bundled with the client instead
      if (
        !url?.startsWith("https://") ||
        !battleUrl?.startsWith("https://") ||
        entries.has(url)
      ) {
        continue;
      }

      const item = this.galleryItem(info);

      entries.set(url, {
        id: Number(info.id),
        url,
        item,
        // Backgrounds stand alone, one per group
        group: { title, items: [item] },
      });
    }

    const sorted = [...entries.values()].sort((a, b) => b.id - a.id);

    await this.readAnimated(sorted);

    const groups = sorted.map(({ group }) => group);

    return { groups } satisfies BackgroundDefinitions;
  }
}
