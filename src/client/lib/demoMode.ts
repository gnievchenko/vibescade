import type { GameItem } from "../../shared/types";
import { SCORES_URL } from "./scores";

/**
 * True in the static build (`npm run build:demo`), which GitHub Pages serves.
 * It lists the linked games in catalog/games.json. It has no server of its own,
 * so it cannot receive submissions, and a separate counter keeps its scores.
 */
export const IS_DEMO = import.meta.env.MODE === "demo";

/** Whether plays and upvotes are counted for everyone, which rankings need. */
export const HAS_SCORES = !IS_DEMO || SCORES_URL !== "";

/** Live: tracked redirect to the external game. Static: the game itself. */
export function getPlayUrl(game: Pick<GameItem, "slug" | "gameUrl">): string {
  return IS_DEMO ? game.gameUrl : `/play/${game.slug}`;
}
