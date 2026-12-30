export interface CreditPeople {
  name: string;
  description?: string;
  url?: string;
  image: string;
}

export const AUTHOR = "TrèsAbhi";

export const OPEN_COLLECTIVE_SLUG = "blitzkit";
export const OPEN_COLLECTIVE_ANONYMOUS_NAMES = new Set(["Guest", "Incognito"]);

export const CROWDIN_PROJECT_ID = 653274;
export const CROWDIN_EXCLUDED_USERNAMES = new Set(["REMOVED_USER", "TresAbhi"]);
export const CROWDIN_REPORT_POLL_INTERVAL = 1000;
// Languages people translated that the website does not support
export const CROWDIN_UNSUPPORTED_LANGUAGE_FLAGS = new Map([["hr", "🇭🇷"]]);

export const THE_GUY: CreditPeople[] = [
  {
    name: AUTHOR,
    description: "Founder and lead developer",
    url: "https://abhi-deep.com/",
    image: "https://github.com/tresabhi.png",
  },
];

export const CONTRIBUTORS: CreditPeople[] = [
  {
    name: "HitJack",
    description: "Developer on website",
    url: "https://marksstuff.com",
    image: "https://github.com/Hitjack007.png",
  },
  {
    name: "aeson000",
    description: "Developer and advisor on game and website",
    url: "https://discord.gg/WHdER7ZPAD",
    image: "/media/users/aeson000.png",
  },
  {
    name: "GonnaHetzMe",
    description: "Developer and advisor on back end",
    url: "https://github.com/karelpak1",
    image: "https://github.com/karelpak1.png",
  },
  {
    name: "ChickenMan7777",
    description: "Moderator and former advisor on game mechanics",
    url: "https://discord.gg/rEsUbXCqD9",
    image: "/media/users/chickenman7777.webp",
  },
  {
    name: "Avenir",
    description: "Moderator and elite Advanced Recon Commando",
    image: "/media/users/avenir.webp",
  },
];

export const HELPERS: CreditPeople[] = [
  {
    name: "Pyogenics",
    description: "Former advisor on game 3D format",
    url: "https://github.com/Pyogenics",
    image: "https://github.com/Pyogenics.png",
  },
  {
    name: "Prince_NA",
    description: "Former advisor on bot and website",
    image: "/media/users/prince-na.webp",
  },
  {
    name: "Vovko",
    description: "Former advisor on bot",
    url: "https://amth.one/",
    image: "https://github.com/cufee.png",
  },
  {
    name: "S0AP",
    description: "Former advisor on and advertiser for bot",
    url: "https://discord.gg/3KfH93um3Y",
    image: "/media/users/s0ap.webp",
  },
  {
    name: "Synx",
    description: "Former advisor on bot and website",
    url: "https://www.youtube.com/@Synx_Blitz",
    image: "/media/users/synx.webp",
  },
  {
    name: "34wotb",
    description: "Former advisor on bot",
    url: "https://www.twitch.tv/34wotb/",
    image: "/media/users/34wotb.jpg",
  },
  {
    name: "HisRoyalFatness",
    description: "Former advisor on website",
    url: "https://www.youtube.com/@hisroyalfatness",
    image: "/media/users/hisroyalfatness.jpg",
  },
  {
    name: "Minitelrose",
    description: "Former advisor on game mechanics",
    url: "https://wotinspector.com/",
    image: "/media/users/minitelrose.webp",
  },
  {
    name: "Maddox",
    description: "Game asset decompression",
    url: "https://github.com/Maddoxkkm",
    image: "https://github.com/Maddoxkkm.png",
  },
  {
    name: "TJ Duff",
    description: "Chief executive cheer leader",
    image: "/media/users/tj-duff.jpg",
  },
];
