import type { GameScore } from "../../shared/types";

/** Address of the score counter the static site uses. The full site counts on its own server. */
export const SCORES_URL = import.meta.env.VITE_SCORES_URL ?? "";

const VISITOR_KEY = "vibescade-visitor";
let visitor = "";

/** crypto.randomUUID exists only on HTTPS pages, and the site may still be opened over HTTP. */
function createId(): string {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
}

function getVisitor(): string {
  if (visitor) return visitor;
  try {
    visitor = localStorage.getItem(VISITOR_KEY) ?? "";
    if (!visitor) {
      visitor = createId();
      localStorage.setItem(VISITOR_KEY, visitor);
    }
  } catch {
    // Private browsing: a new visitor each time the page loads
    visitor ||= createId();
  }
  return visitor;
}

/** False after the counter could not be reached, so an empty chart can say why. */
export let scoresReachable = true;

/** Every game's plays and upvotes, or null when the counter cannot be reached. */
export async function fetchScores(): Promise<Record<string, GameScore> | null> {
  if (!SCORES_URL) return null;
  try {
    const res = await fetch(`${SCORES_URL}/scores`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) throw new Error(`Scores returned ${res.status}`);
    const { scores } = (await res.json()) as { scores: Record<string, GameScore> };
    scoresReachable = true;
    return scores;
  } catch {
    scoresReachable = false;
    return null;
  }
}

/** Fire and forget, so a slow counter never holds up the game. */
export function countPlay(slug: string) {
  if (!SCORES_URL) return;
  fetch(`${SCORES_URL}/plays`, {
    method: "POST",
    body: JSON.stringify({ slug, visitor: getVisitor() }),
    keepalive: true,
  }).catch(() => {});
}

export async function sendVote(
  slug: string,
  upvoted: boolean,
): Promise<{ upvoted: boolean; upvoteCount: number }> {
  const res = await fetch(`${SCORES_URL}/votes`, {
    method: "POST",
    body: JSON.stringify({ slug, visitor: getVisitor(), upvoted }),
  });
  if (!res.ok) throw new Error("Your upvote did not go through. Try again shortly.");
  return res.json();
}
