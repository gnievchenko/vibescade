import type { Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";

const textEncoder = new TextEncoder();

export async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", textEncoder.encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function timingSafeEqualStrings(
  provided: string,
  expected: string,
): Promise<boolean> {
  const [a, b] = await Promise.all([
    crypto.subtle.digest("SHA-256", textEncoder.encode(provided)),
    crypto.subtle.digest("SHA-256", textEncoder.encode(expected)),
  ]);
  return crypto.subtle.timingSafeEqual(a, b);
}

export function getClientIp(c: Context): string {
  return (
    c.req.header("cf-connecting-ip") ||
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1"
  );
}

export async function getOrCreateVisitorHash(c: Context): Promise<string> {
  let vid = getCookie(c, "vc_vid");
  if (!vid) {
    vid = crypto.randomUUID();
    setCookie(c, "vc_vid", vid, {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  const ip = getClientIp(c);
  return sha256Hex(`vid:${vid}|ip:${ip}`);
}

export async function getReadOnlyVisitorHash(c: Context): Promise<string | null> {
  const vid = getCookie(c, "vc_vid");
  if (!vid) return null;
  const ip = getClientIp(c);
  return sha256Hex(`vid:${vid}|ip:${ip}`);
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    textEncoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

export async function signAdminSession(
  secret: string,
  ttlSeconds = 60 * 60 * 24 * 7,
): Promise<string> {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const nonce = crypto.randomUUID();
  const payload = `${exp}.${nonce}`;
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign("HMAC", key, textEncoder.encode(payload));
  const sig = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `${payload}.${sig}`;
}

export async function verifyAdminSession(
  token: string | undefined,
  secret: string | undefined,
): Promise<boolean> {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, providedSig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${expStr}.${nonce}`;
  const key = await importHmacKey(secret);
  const sigBuf = await crypto.subtle.sign("HMAC", key, textEncoder.encode(payload));
  const expectedSig = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return timingSafeEqualStrings(providedSig, expectedSig);
}

export async function checkRateLimit(
  db: D1Database,
  scope: string,
  ip: string,
  maxRequests: number,
  windowMs: number,
): Promise<{ allowed: boolean; remaining: number }> {
  const now = Date.now();
  const bucket = Math.floor(now / windowMs);
  const ipHash = (await sha256Hex(ip)).slice(0, 24);
  const key = `${scope}:${ipHash}:${bucket}`;
  const expiresAt = (bucket + 2) * windowMs;

  // Opportunistic cleanup of expired buckets
  await db
    .prepare("DELETE FROM rate_limits WHERE expires_at < ?")
    .bind(now)
    .run();

  const existing = await db
    .prepare("SELECT count FROM rate_limits WHERE key = ?")
    .bind(key)
    .first<{ count: number }>();

  if (!existing) {
    await db
      .prepare("INSERT INTO rate_limits (key, count, expires_at) VALUES (?, 1, ?)")
      .bind(key, expiresAt)
      .run();
    return { allowed: true, remaining: Math.max(0, maxRequests - 1) };
  }

  if (existing.count >= maxRequests) {
    return { allowed: false, remaining: 0 };
  }

  await db
    .prepare("UPDATE rate_limits SET count = count + 1 WHERE key = ?")
    .bind(key)
    .run();

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count - 1),
  };
}

export async function verifyTurnstileToken(
  token: string,
  secretKey: string,
  ip: string,
): Promise<boolean> {
  if (!secretKey) return true;
  if (!token) return false;
  const form = new FormData();
  form.set("secret", secretKey);
  form.set("response", token);
  form.set("remoteip", ip);
  const res = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: form,
    },
  );
  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return Boolean(data.success);
}

export function validateExternalHttpsUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 2048) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return null;
    if (!parsed.hostname || parsed.hostname.includes(" ")) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function validateMediaUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/media/")) {
    if (trimmed.includes("..") || trimmed.length > 512) return null;
    return trimmed;
  }
  return validateExternalHttpsUrl(trimmed);
}

export function normalizeHandle(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^@+/, "")
    .toLowerCase()
    .replace(/[^a-z0-9_.-]/g, "");
  if (cleaned.length < 2 || cleaned.length > 32) return null;
  return cleaned;
}

export function slugify(raw: string): string {
  const base = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return base || `game-${crypto.randomUUID().slice(0, 8)}`;
}
