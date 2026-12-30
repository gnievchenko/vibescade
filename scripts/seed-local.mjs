import { execFileSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const assetsDir = path.join(root, "seed-assets");
const swiftScript = path.join(root, "scripts", "generate-demo-media.swift");

const now = Date.now();
const hour = 3_600_000;
const day = 24 * hour;

const creators = [
  {
    id: "cr-kairo",
    handle: "kairo_dev",
    displayName: "Kairo Chen",
    bio: "Building high-FPS 3D browser arcade experiments every weekend.",
    socialUrl: "https://x.com/kairo_dev",
    websiteUrl: "https://example.com/kairo",
  },
  {
    id: "cr-mira",
    handle: "mira_builds",
    displayName: "Mira Solis",
    bio: "Synthwave racing, multiplayer arenas, and crunchy WebGL shaders.",
    socialUrl: "https://x.com/mira_builds",
    websiteUrl: "https://example.com/mira",
  },
  {
    id: "cr-tomas",
    handle: "tomas_arcade",
    displayName: "Tomas Lind",
    bio: "Compact turn-based strategy games you can finish on a coffee break.",
    socialUrl: "https://github.com/tomas_arcade",
    websiteUrl: "",
  },
  {
    id: "cr-hana",
    handle: "hana_pixels",
    displayName: "Hana Sato",
    bio: "Physics puzzlers, optical lasers, and chill cosmic toys.",
    socialUrl: "https://x.com/hana_pixels",
    websiteUrl: "",
  },
  {
    id: "cr-diego",
    handle: "diego_fx",
    displayName: "Diego Vega",
    bio: "Instant arcade sports & reactive audio-visual microgames.",
    socialUrl: "https://x.com/diego_fx",
    websiteUrl: "",
  },
  {
    id: "cr-zoe",
    handle: "zoe_vibes",
    displayName: "Zoe Park",
    bio: "Retro top-down chaos inspired by 2000s browser classics.",
    socialUrl: "https://x.com/zoe_vibes",
    websiteUrl: "",
  },
  {
    id: "cr-nova",
    handle: "pixel_nova",
    displayName: "Pixel Nova",
    bio: "Experimental neon multiplayer micro-arenas.",
    socialUrl: "https://x.com/pixel_nova",
    websiteUrl: "",
  },
];

const games = [
  {
    id: "gm-skyline",
    slug: "skyline-canyon-aces",
    title: "Skyline Canyon Aces",
    tagline: "Thread supersonic neon canyon rings and outfly live ghost pilots right in your browser.",
    description:
      "Strap into a delta-wing interceptor and carve through procedurally lit neon canyons at 60 FPS.\n\nControls: Arrow keys / WASD to pitch & roll, Shift for afterburner boost, Space for barrel-roll dodge. Race the daily canyon seed or challenge ghost trails from top pilots.",
    gameUrl: "https://example.com/play/skyline-canyon-aces",
    category: "3d-flight",
    creatorId: "cr-kairo",
    status: "published",
    isFeatured: 1,
    playCount: 28420,
    upvoteCount: 612,
    recentPlays: 120,
    recentUpvotes: 48,
    publishedAt: now - 14 * hour,
  },
  {
    id: "gm-hyperdrift",
    slug: "hyperdrift-tokyo-2099",
    title: "Hyperdrift Tokyo 2099",
    tagline: "Midnight synthwave highway drifter with slipstream boosts and instant ghost replays.",
    description:
      "Hold insane drift angles through rain-slicked neon expressways to build your combo multiplier.\n\nControls: A/D or Left/Right to steer, Space to initiate drift, W/Up to trigger nitrous once your drift gauge hits redline.",
    gameUrl: "https://example.com/play/hyperdrift-tokyo-2099",
    category: "racing",
    creatorId: "cr-mira",
    status: "published",
    isFeatured: 0,
    playCount: 41950,
    upvoteCount: 845,
    recentPlays: 95,
    recentUpvotes: 36,
    publishedAt: now - 3 * day,
  },
  {
    id: "gm-astro",
    slug: "astro-swarm-blitz",
    title: "Astro Swarm Blitz",
    tagline: "Twin-stick starfighter roguelite where every boss drops absurd chain-lightning weapons.",
    description:
      "Survive escalating waves of geometric alien fleets in a punchy 5-minute arcade run.\n\nControls: WASD to move, Mouse to aim & fire, Right-click for phase dash. Stack ricochet lasers, orbital drones, and shockwave shields.",
    gameUrl: "https://example.com/play/astro-swarm-blitz",
    category: "arcade",
    creatorId: "cr-kairo",
    status: "published",
    isFeatured: 0,
    playCount: 19380,
    upvoteCount: 428,
    recentPlays: 78,
    recentUpvotes: 29,
    publishedAt: now - 28 * hour,
  },
  {
    id: "gm-brawltanks",
    slug: "brawl-tanks-io",
    title: "Brawl Tanks IO",
    tagline: "Drop straight into a 16-player destructible neon tank arena — zero installs, instant chaos.",
    description:
      "Ricochet shells around glowing arena walls, blast through cover, and snag rapid-fire powerups before the storm closes in.\n\nControls: WASD to drive, Mouse to aim turret, Left-click to fire.",
    gameUrl: "https://example.com/play/brawl-tanks-io",
    category: "multiplayer",
    creatorId: "cr-mira",
    status: "published",
    isFeatured: 0,
    playCount: 33210,
    upvoteCount: 534,
    recentPlays: 64,
    recentUpvotes: 25,
    publishedAt: now - 4 * day,
  },
  {
    id: "gm-hexsiege",
    slug: "hex-siege-tactics",
    title: "Hex Siege Tactics",
    tagline: "3-minute turn-based hex island conquest with procedural archipelagos and daily seeds.",
    description:
      "Capture resource towers, fortify narrow land bridges, and outmaneuver rival factions in bite-sized strategy matches.\n\nControls: Click/tap hexes to deploy and advance units. Works great on desktop and mobile.",
    gameUrl: "https://example.com/play/hex-siege-tactics",
    category: "strategy",
    creatorId: "cr-tomas",
    status: "published",
    isFeatured: 0,
    playCount: 14760,
    upvoteCount: 391,
    recentPlays: 58,
    recentUpvotes: 24,
    publishedAt: now - 2 * day,
  },
  {
    id: "gm-prism",
    slug: "prism-drop",
    title: "Prism Drop",
    tagline: "Refract laser beams through rotating crystal blocks before the neon tide rises.",
    description:
      "Combine classic block-stacking tension with optical beam puzzles. Align splitters and mirrors to vaporize entire rows in one blinding cascade.\n\nControls: Arrow keys to move/rotate, Space for hard drop.",
    gameUrl: "https://example.com/play/prism-drop",
    category: "puzzle",
    creatorId: "cr-hana",
    status: "published",
    isFeatured: 0,
    playCount: 12490,
    upvoteCount: 356,
    recentPlays: 52,
    recentUpvotes: 22,
    publishedAt: now - 20 * hour,
  },
  {
    id: "gm-striker",
    slug: "cyber-striker-penalty",
    title: "Cyber Striker Penalty",
    tagline: "Curve blazing knuckleballs past an adaptive robo-keeper in sudden-death shootouts.",
    description:
      "Swipe or drag to control spin, elevation, and shot power. Chain 5 top-corner goals to ignite Hyper Strike mode.\n\nControls: Click & drag toward the goal; release to strike.",
    gameUrl: "https://example.com/play/cyber-striker-penalty",
    category: "sports",
    creatorId: "cr-diego",
    status: "published",
    isFeatured: 0,
    playCount: 16820,
    upvoteCount: 289,
    recentPlays: 45,
    recentUpvotes: 17,
    publishedAt: now - 5 * day,
  },
  {
    id: "gm-rooftops",
    slug: "blade-runner-rooftops",
    title: "Rooftop Runner Neon",
    tagline: "One-button grappling hook parkour across rain-slicked megacity skylines.",
    description:
      "Build ridiculous momentum by timing grapple swings off neon billboards and sliding under security drones.\n\nControls: Hold Space / Click to grapple, tap down to slide.",
    gameUrl: "https://example.com/play/blade-runner-rooftops",
    category: "action",
    creatorId: "cr-kairo",
    status: "published",
    isFeatured: 0,
    playCount: 22140,
    upvoteCount: 472,
    recentPlays: 49,
    recentUpvotes: 19,
    publishedAt: now - 6 * day,
  },
  {
    id: "gm-orbit",
    slug: "orbit-slingshot",
    title: "Orbit Slingshot",
    tagline: "Launch micro-probes around pulsing black holes to ignite distant star beacons.",
    description:
      "Use real Newtonian gravity wells to whip your probe through 40 handcrafted cosmic levels — plus a built-in level sharer.\n\nControls: Drag from the launcher to set angle and velocity.",
    gameUrl: "https://example.com/play/orbit-slingshot",
    category: "puzzle",
    creatorId: "cr-hana",
    status: "published",
    isFeatured: 0,
    playCount: 9840,
    upvoteCount: 312,
    recentPlays: 34,
    recentUpvotes: 16,
    publishedAt: now - 9 * hour,
  },
  {
    id: "gm-turbokart",
    slug: "turbo-kart-micro",
    title: "Turbo Kart Micro",
    tagline: "Top-down 8-car micro-machines mayhem with turbo pads and plasma mines.",
    description:
      "Tight cornering, chaotic item boxes, and 12 tabletop circuits inspired by classic Miniclip racers.\n\nControls: Arrow keys to drive, Z/Space to trigger pickup.",
    gameUrl: "https://example.com/play/turbo-kart-micro",
    category: "racing",
    creatorId: "cr-zoe",
    status: "published",
    isFeatured: 0,
    playCount: 11250,
    upvoteCount: 244,
    recentPlays: 30,
    recentUpvotes: 11,
    publishedAt: now - 36 * hour,
  },
  // Pending submissions in the curator queue
  {
    id: "gm-pending-dice",
    slug: "dungeon-dice-dash",
    title: "Dungeon Dice Dash",
    tagline: "Roll glowing relic dice to chain combos through a 10-room pocket dungeon.",
    description:
      "Fast roguelike dice battler with instant browser loads and daily leaderboard runs.",
    gameUrl: "https://example.com/play/dungeon-dice-dash",
    category: "strategy",
    creatorId: "cr-tomas",
    status: "pending",
    isFeatured: 0,
    playCount: 0,
    upvoteCount: 0,
    recentPlays: 0,
    recentUpvotes: 0,
    publishedAt: null,
    submitterNote: "Just shipped v1.2 with sound effects and mobile support!",
  },
  {
    id: "gm-pending-pong",
    slug: "laser-pong-royale",
    title: "Laser Pong Royale",
    tagline: "4-wall neon pong battle royale where the arena shrinks every 15 seconds.",
    description:
      "Deflect supercharged plasma balls against 3 AI or live rivals until only one paddle survives.",
    gameUrl: "https://example.com/play/laser-pong-royale",
    category: "arcade",
    creatorId: "cr-nova",
    status: "pending",
    isFeatured: 0,
    playCount: 0,
    upvoteCount: 0,
    recentPlays: 0,
    recentUpvotes: 0,
    publishedAt: null,
    submitterNote: "Spotted on X — super addictive 60-second rounds.",
  },
];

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
