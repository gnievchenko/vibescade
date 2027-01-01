const MINUTE = 60_000;
const CATALOG_TTL = 5 * MINUTE;
const MISSING_TTL = MINUTE / 2;

let catalogCache: { slugs: Set<string>; readAt: number } | undefined;

async function fetchSlugs(url: string): Promise<string[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Catalog returned ${res.status}`);
  const { games } = (await res.json()) as { games: { slug: string }[] };
  return games.map((game) => game.slug);
}

/** Whether a game is on one of these comma-separated lists. */
export async function isListed(catalogUrls: string, slug: string): Promise<boolean> {
  const age = catalogCache ? Date.now() - catalogCache.readAt : Infinity;
  const known = catalogCache?.slugs.has(slug) ?? false;
  // A game missing from the list may just have been approved, so look again sooner
  if (age < (known ? CATALOG_TTL : MISSING_TTL)) return known;

  const lists = await Promise.allSettled(catalogUrls.split(",").map(fetchSlugs));
  const slugs = new Set(
    lists.flatMap((list) => (list.status === "fulfilled" ? list.value : [])),
  );
  const failed = lists.find((list) => list.status === "rejected");
  if (failed) {
    // An old list is better than losing plays
    catalogCache?.slugs.forEach((old) => slugs.add(old));
    if (slugs.size === 0) throw failed.reason;
  }
  catalogCache = { slugs, readAt: Date.now() };
  return slugs.has(slug);
}
