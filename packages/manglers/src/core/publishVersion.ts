import { Version, Versions } from "@blitzkit/protos";
import { sortBy } from "lodash-es";
import { EIGEN_SCHEMA_VERSION } from "../config/eigen";

// Points a version to its new manifest. The order comes from every version the
// game has, oldest to latest, and the latest is the current one
export function publishVersion(
  published: Versions,
  order: string[],
  id: string,
  manifest: bigint,
) {
  const latest = order.at(-1);
  const others = published.versions
    .filter((version) => version.id !== id)
    .map((version) => ({
      ...version,

      current: version.id === latest,
    }));
  const version = Version.create({
    ...published.versions.find((version) => version.id === id),

    id,
    manifest,
    // TODO: tag open tests
    current: id === latest,
  });

  return Versions.create({
    schema_version: EIGEN_SCHEMA_VERSION,
    versions: sortBy([...others, version], ({ id }) => order.indexOf(id)),
  });
}
