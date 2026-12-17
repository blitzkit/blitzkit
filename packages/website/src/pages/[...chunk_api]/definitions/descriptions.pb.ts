import { DescriptionDefinitions } from "@blitzkit/protos";
import { api } from "../../../api/dynamic";

export { getStaticPaths } from "../_index";

export async function GET() {
  const definitions = await api.descriptions();
  const bytes = DescriptionDefinitions.encode(definitions).finish();

  return new Response(bytes);
}
