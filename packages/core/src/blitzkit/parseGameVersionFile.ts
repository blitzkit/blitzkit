import type { VersionTxt } from "../types";

const BUILD_PATTERN = /^(\d+)\.(\d+)\.(\d+)\.(\d+)_(\d+)$/;

export function parseGameVersionFile(text: string) {
  const words = text.trim().split(" ");

  if (words.length !== 3) {
    throw new Error(`Expected 3 words in version.txt, found ${words.length}`);
  }

  const [build, branch, target] = words;
  const match = build.match(BUILD_PATTERN);

  if (match === null) throw new Error(`Unknown build format ${build}`);

  const [major, minor, patch, buildNumber, revision] = match
    .slice(1)
    .map(Number);

  return {
    build,
    major,
    minor,
    patch,
    buildNumber,
    revision,
    branch,
    target,
  } satisfies VersionTxt;
}
