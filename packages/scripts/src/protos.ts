import { execFile } from "child_process";
import { mkdir, readdir, rm, writeFile } from "fs/promises";

const TEMP = "../../temp";
const TS_PROTO_EXECUTABLE = "../../node_modules/.bin/protoc-gen-ts_proto";
const ROOT = "../protos/src";
const DIRECTORIES = ["blitzkit", "cooked"];

await mkdir(TEMP, { recursive: true });

let args = "";

args += `--plugin=${TS_PROTO_EXECUTABLE}\n`;
args += "--ts_proto_opt=esModuleInterop=true\n";
args += "--ts_proto_opt=oneof=unions-value\n";
args += "--ts_proto_opt=unrecognizedEnum=false\n";
args += "--ts_proto_opt=snakeToCamel=false\n";
args += `--ts_proto_out=${ROOT}\n`;
args += `-I=${ROOT}\n`;

for (const directory of DIRECTORIES) {
  const path = `${ROOT}/${directory}`;
  const files = await readdir(path);

  let index = "";
  index += "// @ts-nocheck\n";

  for (const file of files) {
    if (file.endsWith(".proto")) {
      const name = file.slice(0, -6);

      index += `export * from "./${name}";\n`;
      args += `${path}/${file}\n`;
    }

    if (file.endsWith(".ts")) {
      await rm(`${path}/${file}`);
    }
  }

  await writeFile(`${path}/index.ts`, index);
}

await writeFile(`${TEMP}/protoc.txt`, args);

execFile("protoc", [`@${TEMP}/protoc.txt`], (error, stdout, stderr) => {
  if (error) throw new Error(error.message);
  if (stderr) console.error(stderr);
  if (stdout) console.log(stdout);
});
