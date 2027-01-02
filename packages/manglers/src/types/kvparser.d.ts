declare module "kvparser" {
  // Every value is a string, or an object of more of them
  export function parse(input: string): unknown;
}
