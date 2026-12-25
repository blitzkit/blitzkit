import { parseMetadataDat } from "@blitzkit/core/src/blitzkit/parseMetadataDat";
import { parse } from "node:path";

const path = Bun.argv[2];

if (path === undefined) {
  console.error("Usage: scripts/debug-dat.sh <path to cache .dat>");
  process.exit(1);
}

const dat = await Bun.file(path).bytes();
const { name } = parse(path);
const output = `../../temp/dats/${name}.json`;

await Bun.write(output, JSON.stringify(parseMetadataDat(dat), null, 2));

console.log(`Wrote ${output}`);
