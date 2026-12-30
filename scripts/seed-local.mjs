import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const assetsDir = path.join(root, "seed-assets");
const swiftScript = path.join(root, "scripts", "generate-demo-media.swift");

const now = Date.now();
const hour = 3_600_000;
const day = 24 * hour;

// Sample catalog shared with the static demo build (npm run build:demo)
const { creators, games: sampleGames } = JSON.parse(
  readFileSync(path.join(root, "demo", "data.json"), "utf8"),
);
const games = sampleGames.map(({ publishedHoursAgo, ...game }) => ({
  ...game,
  publishedAt: publishedHoursAgo === null ? null : now - publishedHoursAgo * hour,
}));

function run(cmd, args) {
  execFileSync(cmd, args, { stdio: "inherit" });
}

// 1. Generate PNG thumbnails and MP4 looping gameplay clips via macOS Swift script
const sampleClip = path.join(assetsDir, "videos", "skyline-canyon-aces.mp4");
if (!existsSync(sampleClip)) {
  console.log("Generating demo arcade thumbnails and MP4 gameplay clips...");
  run("swift", [
    "-module-cache-path",
    "/tmp/swift-module-cache",
    swiftScript,
    assetsDir,
  ]);
} else {
  console.log("Demo media assets already exist in seed-assets/, skipping generation.");
}

// 2. Apply local D1 migrations
console.log("Applying D1 migrations locally...");
run("npx", ["wrangler", "d1", "migrations", "apply", "vibescade-db", "--local", "-y"]);

// 3. Upload thumbnails and videos to local R2 bucket
console.log("Uploading demo media to local R2 bucket (vibescade-media)...");
for (const g of games) {
  const thumbFile = path.join(assetsDir, "thumbnails", `${g.slug}.png`);
  const videoFile = path.join(assetsDir, "videos", `${g.slug}.mp4`);
  run("npx", [
    "wrangler",
    "r2",
    "object",
    "put",
    `vibescade-media/thumbnails/${g.slug}.png`,
    "--file",
    thumbFile,
    "--content-type",
    "image/png",
    "--local",
  ]);
  run("npx", [
    "wrangler",
    "r2",
    "object",
    "put",
    `vibescade-media/videos/${g.slug}.mp4`,
    "--file",
    videoFile,
    "--content-type",
    "video/mp4",
    "--local",
  ]);
}

// 4. Build idempotent SQL seed file and execute on local D1
const esc = (s) => `'${String(s ?? "").replaceAll("'", "''")}'`;
const lines = [
  "DELETE FROM play_events;",
  "DELETE FROM upvotes;",
  "DELETE FROM games;",
  "DELETE FROM creators;",
];

for (const c of creators) {
  lines.push(
    `INSERT INTO creators (id, handle, display_name, bio, avatar_url, social_url, website_url, created_at, updated_at) VALUES (${esc(c.id)}, ${esc(c.handle)}, ${esc(c.displayName)}, ${esc(c.bio)}, '', ${esc(c.socialUrl)}, ${esc(c.websiteUrl)}, ${now - 10 * day}, ${now});`,
  );
}

for (const g of games) {
  const thumbUrl = `/media/thumbnails/${g.slug}.png`;
  const videoUrl = `/media/videos/${g.slug}.mp4`;
  const pubVal = g.publishedAt === null ? "NULL" : String(g.publishedAt);
  lines.push(
    `INSERT INTO games (id, slug, title, tagline, description, game_url, category, thumbnail_url, video_url, creator_id, status, is_featured, play_count, upvote_count, submitter_note, published_at, created_at, updated_at) VALUES (${esc(g.id)}, ${esc(g.slug)}, ${esc(g.title)}, ${esc(g.tagline)}, ${esc(g.description)}, ${esc(g.gameUrl)}, ${esc(g.category)}, ${esc(thumbUrl)}, ${esc(videoUrl)}, ${esc(g.creatorId)}, ${esc(g.status)}, ${g.isFeatured}, ${g.playCount}, ${g.upvoteCount}, ${esc(g.submitterNote || "")}, ${pubVal}, ${g.publishedAt ?? now - 2 * hour}, ${now});`,
  );

  // Seed recent play_events & upvotes to power authentic Hottest rankings
  for (let i = 0; i < g.recentPlays; i++) {
    const ts = now - Math.floor((i / Math.max(1, g.recentPlays)) * 5 * day);
    lines.push(
      `INSERT INTO play_events (game_id, visitor_hash, created_at) VALUES (${esc(g.id)}, ${esc(`seed-p-${g.id}-${i}`)}, ${ts});`,
    );
  }
  for (let i = 0; i < g.recentUpvotes; i++) {
    const ts = now - Math.floor((i / Math.max(1, g.recentUpvotes)) * 5 * day);
    lines.push(
      `INSERT INTO upvotes (game_id, visitor_hash, created_at) VALUES (${esc(g.id)}, ${esc(`seed-u-${g.id}-${i}`)}, ${ts});`,
    );
  }
}

const seedSqlPath = path.join(assetsDir, "seed.sql");
writeFileSync(seedSqlPath, lines.join("\n") + "\n", "utf8");

console.log("Seeding local D1 database...");
run("npx", [
  "wrangler",
  "d1",
  "execute",
  "vibescade-db",
  "--local",
  "--file",
  seedSqlPath,
]);

console.log("\n✅ Local Vibescade D1 + R2 seeded successfully!");
console.log("   - 10 published arcade games + 2 pending submissions in /admin");
console.log("   - 12 PNG thumbnails + 12 looping MP4 gameplay clips in local R2");
console.log("   - Admin passphrase (from .dev.vars): vibescade-admin");
