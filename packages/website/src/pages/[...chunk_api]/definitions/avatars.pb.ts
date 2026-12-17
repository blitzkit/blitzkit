import { AvatarDefinitions } from "@blitzkit/protos";
import { api } from "../../../api/dynamic";

export { getStaticPaths } from "../_index";

export async function GET() {
  const definitions = await api.avatars();
  const bytes = AvatarDefinitions.encode(definitions).finish();

  return new Response(bytes);
}
