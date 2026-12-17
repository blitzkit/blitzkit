import { BackgroundDefinitions } from "@blitzkit/protos";
import { api } from "../../../api/dynamic";

export { getStaticPaths } from "../_index";

export async function GET() {
  const definitions = await api.backgrounds();
  const bytes = BackgroundDefinitions.encode(definitions).finish();

  return new Response(bytes);
}
