export function computeHotScore(row: {
  recent_plays: number;
  recent_upvotes: number;
  play_count: number;
  upvote_count: number;
  is_featured: number;
  published_at: number | null;
  created_at: number;
}): number {
  const now = Date.now();
  const refTime = row.published_at ?? row.created_at;
  const ageHours = Math.max(1, (now - refTime) / 3_600_000);
  const engagement =
    row.recent_plays * 1.6 +
    row.recent_upvotes * 4.5 +
    row.play_count * 0.12 +
    row.upvote_count * 0.6 +
    (row.is_featured ? 260 : 0);
  const score = engagement / Math.pow(ageHours + 6, 0.82);
  return Math.round(score * 100) / 100;
}
