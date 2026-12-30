import { CookedResource } from "@blitzkit/core";

export interface Tool {
  id: string;

  slug?: string;

  requires?: CookedResource[];

  banner_background_position: "top" | "center" | "bottom";
  hide_in_navbar?: boolean;
}

export const TOOLS: Record<string, Tool> = {
  home: {
    id: "home",
    slug: "",
    banner_background_position: "center",
  },
  tanks: {
    id: "tanks",
    banner_background_position: "top",
  },
  // players: {
  //   id: "players",
  //   banner_background_position: "top",
  // },
  tech_tree: {
    id: "tech_tree",
    slug: "tech-tree",
    banner_background_position: "top",
  },
  compare: {
    id: "compare",
    banner_background_position: "bottom",
  },
  performance: {
    id: "performance",
    banner_background_position: "bottom",
  },
  playlist: {
    id: "playlist",
    banner_background_position: "bottom",
  },
  mixer: {
    id: "mixer",
    banner_background_position: "bottom",
  },
  guesser: {
    id: "guesser",
    banner_background_position: "bottom",
  },
  tankdle: {
    id: "tankdle",
    banner_background_position: "top",
  },
  avatars: {
    id: "avatars",
    requires: [CookedResource.BaseStuff],
    banner_background_position: "bottom",
  },
  backgrounds: {
    id: "backgrounds",
    requires: [CookedResource.BaseStuff],
    banner_background_position: "bottom",
  },
  session: {
    id: "session",
    banner_background_position: "bottom",
  },
  tier_list: {
    id: "tier_list",
    slug: "tier-list",
    banner_background_position: "top",
  },
  embed: {
    id: "embed",
    banner_background_position: "top",
  },
  // api: {
  //   id: "api",
  //   banner_background_position: "bottom",
  // },
  changelogs: {
    id: "changelogs",
    banner_background_position: "bottom",
  },
  credits: {
    id: "credits",
    banner_background_position: "top",
  },
};

export interface ToolGroup {
  // Key into strings.home, which titles the group on the home page
  id: string;
  // Where clicking the group's title in the navbar goes
  default: string;
  tools: string[];
}

export const TOOL_GROUPS: ToolGroup[] = [
  {
    id: "tanks",
    default: "tanks",
    tools: ["tanks", "compare", "tech_tree", "performance"],
  },
  {
    id: "players",
    default: "session",
    tools: [/* "players", */ "session"],
  },
  {
    id: "games",
    default: "mixer",
    tools: ["mixer", "guesser", "tankdle"],
  },
  {
    id: "tools",
    default: "tier_list",
    tools: ["tier_list", "playlist", "embed"],
  },
  {
    id: "cosmetics",
    default: "avatars",
    tools: ["avatars", "backgrounds"],
  },
  {
    id: "technical",
    default: "changelogs",
    tools: [/* "api", */ "changelogs", "credits"],
  },
];

export enum ToolBannerSize {
  Thumbnail = "thumbnail",
  Poster = "poster",
  Full = "full",
}

export const TOOL_BANNER_HEIGHTS: Record<ToolBannerSize, number | null> = {
  [ToolBannerSize.Thumbnail]: 128,
  [ToolBannerSize.Poster]: 480 * 1.5,
  [ToolBannerSize.Full]: null,
};
