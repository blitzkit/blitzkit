import type { APIContext } from "astro";
import { stuffMediaResponse } from "./stuffMediaResponse";

export interface StuffMediaProps {
  url: string;
}

export async function GET({ props }: APIContext<StuffMediaProps>) {
  return await stuffMediaResponse(props.url);
}
