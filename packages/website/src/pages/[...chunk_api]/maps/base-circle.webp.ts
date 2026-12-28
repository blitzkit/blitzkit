import { vfs } from "../../../core/blitzkit/vfs";

export { getStaticPaths } from "../_index";

export async function GET() {
  const texture = await vfs.file("Data/Gfx/BaseCircle/basecircle.packed.webp");

  return new Response(new Uint8Array(texture));
}
