import { TechTreeDefinitions } from "@blitzkit/protos";
import { api } from "../../../api/dynamic";

export { getStaticPaths } from "../_index";

export async function GET() {
  const definitions = await api.techTree();
  const bytes = TechTreeDefinitions.encode(definitions).finish();

  return new Response(bytes);
}
