import { Version, Versions, VersionType } from "@blitzkit/protos";
import { sortBy } from "lodash-es";
import { EIGEN_SCHEMA_VERSION } from "../config/eigen";

// Points a version to its new manifest and makes it the current one. The order
// comes from every version the game has, oldest to latest
export function publishVersion(
  published: Versions,
  order: string[],
  id: string,
  manifest: bigint,
) {
  const others = published.versions
    .filter((version) => version.id !== id)
    .map((version) => ({
      ...version,

      current: false,
    }));
  const version = Version.create({
    ...published.versions.find((version) => version.id === id),

    id,
    manifest,
    // TODO: tell betas and alphas apart
    type: VersionType.VERSION_TYPE_RELEASE,
    current: true,
  });

  return Versions.create({
    schema_version: EIGEN_SCHEMA_VERSION,
    versions: sortBy([...others, version], ({ id }) => order.indexOf(id)),
  });
}
