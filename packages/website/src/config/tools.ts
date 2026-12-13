import { CookedResource } from "@blitzkit/core";
import { discordLink } from "./socials";

export interface Tool {
  id: string;

  slug?: string;
  href?: string;

  disabled?: boolean;
  requires?: CookedResource[];

  banner_background_position: "top" | "center" | "bottom";
  hide_in_navbar?: boolean;
}

export const tools: Record<string, Tool> = {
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
  //   disabled: true,
  //   id: "players",
  //   banner_background_position: "top",
  // },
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
  more: {
    id: "more",
    href: discordLink,
    banner_background_position: "bottom",
  },
  // api: {
  //   disabled: true,
  //   id: "api",
  //   banner_background_position: "bottom",
  // },
  changelogs: {
    id: "changelogs",
    banner_background_position: "bottom",
  },
  credits: {
    disabled: true,
    id: "credits",
    banner_background_position: "center",
    hide_in_navbar: true,
  },
};

export interface ToolGroup {
  // Key into strings.home, which titles the group on the home page
  id: string;
  // Where clicking the group's title in the navbar goes
  default: string;
  tools: string[];
}

// TODO: add the tech tree tool

export const toolGroups: ToolGroup[] = [
  {
    id: "tanks",
    default: "tanks",
    tools: ["tanks", "compare", "performance"],
  },
  {
    id: "players",
    default: "session",
    tools: [/* "players", */ "session"],
  },
  {
    id: "games",
    default: "mixer",
    tools: ["mixer", "guesser"],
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
    tools: [/* "api", */ "changelogs"],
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
