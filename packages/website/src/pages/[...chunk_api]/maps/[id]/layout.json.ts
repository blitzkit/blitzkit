import type { APIContext } from "astro";
import { readMapLayout } from "../../../../core/maps/readMapLayout";

export { getStaticPaths } from "./_index";

export async function GET({ props }: APIContext<{ id: number }>) {
  const layout = await readMapLayout(props.id);

  return new Response(JSON.stringify(layout));
}
