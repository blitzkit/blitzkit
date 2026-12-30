import HostedGitInfo from "hosted-git-info";
import { once, sortBy } from "lodash-es";

interface BunLock {
  lockfileVersion: number;
  // The first element is always `name@version`
  packages: Record<string, [string, ...unknown[]]>;
}

interface PackageJson {
  name: string;
  repository?: string | { type?: string; url: string; directory?: string };
}

export interface PackageRepository {
  owner: string;
  name: string;
}

export const readPackageRepositories = once(async () => {
  const lockfile = await Bun.file("../../bun.lock").text();
  const lock = Bun.JSONC.parse(lockfile) as BunLock;
  const names = new Set<string>();
  const repositories = new Map<string, PackageRepository>();

  for (const [id] of Object.values(lock.packages)) {
    if (id.includes("@workspace:")) continue;

    names.add(id.slice(0, id.lastIndexOf("@")));
  }

  for (const name of names) {
    const file = Bun.file(`../../node_modules/${name}/package.json`);
    const exists = await file.exists();

    // Binaries for other platforms are locked but never installed
    if (!exists) continue;

    const { repository } = (await file.json()) as PackageJson;
    const url = typeof repository === "object" ? repository.url : repository;

    // Some packages declare no repository
    if (url === undefined) continue;

    const info = HostedGitInfo.fromUrl(url);

    if (info?.type !== "github" || info.user === null) {
      throw new Error(`${name} is not hosted on GitHub: ${url}`);
    }

    repositories.set(`${info.user}/${info.project}`.toLowerCase(), {
      owner: info.user,
      name: info.project,
    });
  }

  return sortBy(
    [...repositories.values()],
    [({ owner }) => owner.toLowerCase(), ({ name }) => name.toLowerCase()],
  );
});
