export const REGIONS = ["com", "eu", "asia"] as const;

export type Region = (typeof REGIONS)[number];
