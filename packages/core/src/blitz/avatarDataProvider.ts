import { AvatarCategory } from "@blitzkit/protos";
import {
  StuffType,
  type BaseStuff,
  type PlayerAvatarParams,
  type StuffInfo,
} from "./baseStuff";

// A recreation of the client's AvatarDataProvider, which feeds the avatar
// screen (UI/Screens3/Lobby/Avatars/AvatarsScreen.yaml). That screen has one
// tab per category, each a grid of chains, and a chain lists the tiers of one
// progressive avatar, or a lone avatar. Every avatar shows its own title; a
// chain has none.
//
// Ported: categories, hiding, chain links and their repair, chain order.
// Left out: the account's side of the screen (received and installed tiers,
// badges, quest progress), which needs a logged in account.

// Base stuff's avatarCategory values, case ignored. The game titles "event" as
// Special and has no title for "special", so both land there
const AVATAR_CATEGORIES = new Map([
  ["premium", AvatarCategory.AVATAR_CATEGORY_PREMIUM],
  ["progress", AvatarCategory.AVATAR_CATEGORY_ACCUMULATIVE],
  ["event", AvatarCategory.AVATAR_CATEGORY_SPECIAL],
  ["special", AvatarCategory.AVATAR_CATEGORY_SPECIAL],
  ["other", AvatarCategory.AVATAR_CATEGORY_OTHER],
]);

// Guards the walk along chain links against a loop in the data
const MAX_CHAIN_LENGTH = 2 ** 8;

export interface AvatarDescription {
  info: StuffInfo;
  params: PlayerAvatarParams;
  // Missing on hidden leftovers, like the plain team colored avatars
  category?: AvatarCategory;
  priority?: number;
  invisible: boolean;
}

// The client's AvatarChain without the account's state (selectedIndex,
// installedIndex, receivedCount, badgeCount)
export interface AvatarChain {
  // Lowest tier first
  avatars: AvatarDescription[];
  category: AvatarCategory;
  // The highest of its tiers'
  priority?: number;
}

export class AvatarDataProvider {
  // Keyed by item name
  readonly avatars = new Map<string, AvatarDescription>();
  // The visible chains of every category, in screen order
  readonly categories = new Map<AvatarCategory, AvatarChain[]>();

  private readonly chainNext = new Map<string, string>();
  private readonly chainPrev = new Map<string, string>();

  constructor(baseStuff: BaseStuff) {
    for (const [info, raw] of Object.values(baseStuff)) {
      if (info.type !== StuffType.PlayerAvatar) continue;

      const params = raw as PlayerAvatarParams;
      const priorityString = params["player_avatar.avatarPriority"];
      const category = this.readCategory(info, params);
      const priority =
        priorityString === undefined ? undefined : Number(priorityString);
      const invisible = params["player_avatar.invisibleInAvatars"] === "true";

      this.avatars.set(info.name, {
        info,
        params,
        category,
        priority,
        invisible,
      });
    }

    this.linkChains();
    this.createAvatarChainDescriptions();
  }

  getChainNext(name: string) {
    return this.chainNext.get(name);
  }

  getChainPrev(name: string) {
    return this.chainPrev.get(name);
  }

  // TODO: port how the client picks the category; temporary by lifetime is
  // inferred from the data, where only timed avatars lack a category
  private readCategory(info: StuffInfo, params: PlayerAvatarParams) {
    if (info.lifetime !== undefined) {
      return AvatarCategory.AVATAR_CATEGORY_TEMPORARY;
    }

    const name = params["player_avatar.avatarCategory"];

    if (name === undefined) return;

    const key = name.toLowerCase();

    if (!AVATAR_CATEGORIES.has(key)) {
      throw new Error(`Avatar ${info.name} has unknown category ${name}`);
    }

    return AVATAR_CATEGORIES.get(key)!;
  }

  // Reads the links both ways and repairs them, like the client's "fix
  // 'chain.prev'" and "fix 'chain.next'". TODO: port the client's exact
  // repair; here a next link wins over a prev link that disagrees with it,
  // which fixes the tiers that only link forward and the ones whose prev was
  // copied from an older chain
  private linkChains() {
    for (const [name, { params }] of this.avatars) {
      const next = params["chain.next"];
      const prev = params["chain.prev"];

      if (next !== undefined && this.avatars.has(next)) {
        this.chainNext.set(name, next);
      }

      if (prev !== undefined && this.avatars.has(prev)) {
        this.chainPrev.set(name, prev);
      }
    }

    for (const [name, next] of this.chainNext) {
      this.chainPrev.set(next, name);
    }

    for (const [name, prev] of this.chainPrev) {
      if (!this.chainNext.has(prev)) this.chainNext.set(prev, name);
    }

    // A prev its tier doesn't link back to would hide the avatar from every
    // chain, so it starts its own instead
    for (const [name, prev] of this.chainPrev) {
      if (this.chainNext.get(prev) !== name) this.chainPrev.delete(name);
    }
  }

  // TODO: port whether the client drops hidden tiers before or after it
  // links them, and how it sorts a tab; here hidden tiers are dropped from
  // linked chains, and a tab sorts by priority, highest first, then newest
  private createAvatarChainDescriptions() {
    for (const category of Object.values(AvatarCategory)) {
      if (typeof category !== "number") continue;

      this.categories.set(category, []);
    }

    for (const [name, head] of this.avatars) {
      if (this.chainPrev.has(name)) continue;

      const avatars = [head];
      let next = this.chainNext.get(name);

      while (next !== undefined && avatars.length < MAX_CHAIN_LENGTH) {
        avatars.push(this.avatars.get(next)!);
        next = this.chainNext.get(next);
      }

      const visible = avatars.filter(({ invisible }) => !invisible);

      if (visible.length === 0) continue;

      // TODO: port the tab of a shown avatar with no category or lifetime, like
      // avatar_eSportsGeek_rare; Other is a guess
      const category =
        visible[0].category ?? AvatarCategory.AVATAR_CATEGORY_OTHER;

      const priorities = visible
        .map(({ priority }) => priority)
        .filter((priority) => priority !== undefined);
      const priority =
        priorities.length === 0 ? undefined : Math.max(...priorities);

      this.categories.get(category)!.push({
        avatars: visible,
        category,
        priority,
      });
    }

    for (const chains of this.categories.values()) {
      chains.sort((a, b) => {
        if (a.priority !== b.priority) {
          if (a.priority === undefined) return 1;
          if (b.priority === undefined) return -1;

          return b.priority - a.priority;
        }

        return Number(b.avatars[0].info.id) - Number(a.avatars[0].info.id);
      });
    }
  }
}
