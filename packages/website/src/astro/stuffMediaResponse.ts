import { IMAGE_QUALITY } from "@blitzkit/core";
import sharp from "sharp";

export async function stuffMediaResponse(url: string) {
  if (import.meta.env.DEV) {
    return Response.redirect(url);
  }

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`${url} responded with ${response.status}`);
  }

  const body = await response.arrayBuffer();

  if (url.endsWith(".webp")) return new Response(body);

  const webp = await sharp(body).webp({ quality: IMAGE_QUALITY }).toBuffer();

  return new Response(new Uint8Array(webp));
}
