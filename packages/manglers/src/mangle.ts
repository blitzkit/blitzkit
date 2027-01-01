import { assertSecret } from "@blitzkit/core";
import { GAME_MANGLERS } from "./config/gameManglers";

const game = assertSecret(import.meta.env.GAME);

if (!GAME_MANGLERS.has(game)) throw new Error(`No mangler for game "${game}"`);

GAME_MANGLERS.get(game)!.mangle();
