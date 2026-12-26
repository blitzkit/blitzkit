export interface DisplayParamsClasses {
  Light: number;
  Medium: number;
  Heavy: number;
  AT_SPG: number;
}

// The numbers in the description of an item. Empty elements parse to an empty
// string
export type DisplayParams =
  "" | Record<string, number | DisplayParamsClasses | Record<string, unknown>>;
