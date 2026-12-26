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

// CI clones without old blobs, and detecting renames would download them one by
// one. Without it a rename counts as an add, so a promoted version dates from
// its promotion
const log = await git.raw([
  "log",
  "--no-renames",
  "--diff-filter=A",
  "--format=@%aI",
  "--name-only",
  "--",
  "docs/changelogs",
]);
const dates = new Map<string, Date>();

// Commits run newest first, so the oldest add of a path is the one that stays
for (const commit of log.split("@").slice(1)) {
  const [added, ...paths] = commit.trim().split(/\n+/);
  const date = new Date(added);

  for (const path of paths) dates.set(path, date);
}

const entries = Object.entries(files).map(([file, markdown]) => {
  const version = file.replace(ROOT, "").replace(".md", "");
  const date = dates.get(`docs/changelogs/${version}.md`);
  const lineEnd = markdown.indexOf("\n");
  const title = markdown.slice("# ".length, lineEnd).trim();
  const content = markdown.slice(lineEnd + 1);

  return [version, { title, content, date } satisfies Changelog] as const;
});

// Every changelog keyed by version, newest first
export const changelogs = new Map(
  entries.sort(([a], [b]) => compareVersions(b, a)),
);
