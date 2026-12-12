import { compareVersions } from "compare-versions";
import { git } from "./git";

export interface Changelog {
  // The leading "# " heading, split out so pages can lay it out themselves
  title: string;
  content: string;
  // When the changelog was committed under its version, missing until it is
  date: Date | undefined;
}

const ROOT = "../../../../../docs/changelogs/";

const files = import.meta.glob<string>("../../../../../docs/changelogs/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
});

const entries = await Promise.all(
  Object.entries(files).map(async ([file, markdown]) => {
    const version = file.replace(ROOT, "").replace(".md", "");
    // The oldest add or rename, so a promoted version dates from its promotion
    const log = await git.raw([
      "log",
      "--follow",
      "--diff-filter=AR",
      "--format=%aI",
      "--",
      `docs/changelogs/${version}.md`,
    ]);
    const added = log.trim().split("\n").at(-1);
    const date = added ? new Date(added) : undefined;
    const lineEnd = markdown.indexOf("\n");
    const title = markdown.slice("# ".length, lineEnd).trim();
    const content = markdown.slice(lineEnd + 1);

    return [version, { title, content, date } satisfies Changelog] as const;
  }),
);

// Every changelog keyed by version, newest first
export const changelogs = new Map(
  entries.sort(([a], [b]) => compareVersions(b, a)),
);
