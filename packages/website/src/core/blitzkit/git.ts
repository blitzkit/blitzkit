import { simpleGit } from "simple-git";

const repository = (await simpleGit().revparse(["--show-toplevel"])).trim();

// Runs from the repository root, so paths are relative to it wherever this is
// imported from. Server only: it spawns git processes
export const git = simpleGit(repository);
