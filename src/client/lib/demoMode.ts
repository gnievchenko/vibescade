import type { GameItem } from "../../shared/types";

/**
 * True in the static build (`npm run build:demo`), which GitHub Pages serves.
 * It lists the linked games in catalog/games.json and has no server, so it
 * cannot count plays, rank games or receive submissions.
 */
export const IS_DEMO = import.meta.env.MODE === "demo";

/** Live: tracked redirect to the external game. Static: the game itself. */
export function getPlayUrl(game: Pick<GameItem, "slug" | "gameUrl">): string {
  return IS_DEMO ? game.gameUrl : `/play/${game.slug}`;
}
