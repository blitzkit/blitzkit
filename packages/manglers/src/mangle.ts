import { assertSecret } from "@blitzkit/core";
import { games } from "./games";

const game = assertSecret(import.meta.env.GAME);

if (!games.has(game)) throw new Error(`No mangler for game "${game}"`);

await games.get(game)!.mangle();

// steam-user keeps the process alive even after logging off
process.exit();
