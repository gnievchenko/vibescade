import { useSyncExternalStore } from "react";

/** A visitor's own games. They live in this browser only, so no account is needed. */
interface MyGames {
  /** Slugs, last played first. */
  recent: string[];
  /** Slugs, last added first. */
  favourites: string[];
  /** Games "Did you enjoy it?" was already asked about. */
  asked: string[];
}

const STORAGE_KEY = "vibescade-my-games";
const RECENT_KEPT = 12;

function load(): MyGames {
  const empty: MyGames = { recent: [], favourites: [], asked: [] };
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") };
  } catch {
    return empty;
  }
}

let current = load();
const listeners = new Set<() => void>();

function update(change: (games: MyGames) => Partial<MyGames>) {
  // Another tab may have written since, so start from what is stored now
  const stored = load();
  current = { ...stored, ...change(stored) };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Private browsing: the lists just last until the page closes
  }
  listeners.forEach((listener) => listener());
}

window.addEventListener("storage", (e) => {
  if (e.key !== STORAGE_KEY) return;
  current = load();
  listeners.forEach((listener) => listener());
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useMyGames = () => useSyncExternalStore(subscribe, () => current);

/** The game opened last from this tab, until "Did you enjoy it?" has dealt with it. */
let launched: { slug: string; at: number } | null = null;

export function recordLaunch(slug: string) {
  launched = { slug, at: Date.now() };
  update(({ recent }) => ({
    recent: [slug, ...recent.filter((item) => item !== slug)].slice(0, RECENT_KEPT),
  }));
}

/** The launched game if the visitor was away at least this long and was not asked about it yet. */
export function takeGameToAskAbout(minAwayMs: number): string | null {
  if (!launched || Date.now() - launched.at < minAwayMs) return null;
  const { slug } = launched;
  launched = null;
  if (current.asked.includes(slug)) return null;
  update(({ asked }) => ({ asked: [...asked, slug] }));
  return slug;
}

export function toggleFavourite(slug: string) {
  update(({ favourites }) => ({
    favourites: favourites.includes(slug)
      ? favourites.filter((item) => item !== slug)
      : [slug, ...favourites],
  }));
}
