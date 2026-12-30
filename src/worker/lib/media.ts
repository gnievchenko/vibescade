import type { Context } from "hono";

export const MAX_THUMBNAIL_BYTES = 3 * 1024 * 1024; // 3 MB
export const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB

const THUMBNAIL_MIME_TO_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

const VIDEO_MIME_TO_EXT: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export async function uploadMediaToR2(
  bucket: R2Bucket,
  file: File,
  kind: "thumbnail" | "video",
): Promise<{ url: string; key: string; size: number; contentType: string }> {
  const contentType = (file.type || "").toLowerCase().split(";")[0].trim();

  if (kind === "thumbnail") {
    const ext = THUMBNAIL_MIME_TO_EXT[contentType];
    if (!ext) {
      throw new Error("Thumbnail must be a PNG, JPEG, or WebP image.");
    }
    if (file.size <= 0 || file.size > MAX_THUMBNAIL_BYTES) {
      throw new Error("Thumbnail image must be 3 MB or smaller.");
    }
    const key = `thumbnails/${crypto.randomUUID()}.${ext}`;
    await bucket.put(key, file.stream(), {
      httpMetadata: {
        contentType,
        cacheControl: "public, max-age=31536000, immutable",
      },
    });
    return { url: `/media/${key}`, key, size: file.size, contentType };
  }

  const ext = VIDEO_MIME_TO_EXT[contentType];
  if (!ext) {
    throw new Error("Gameplay clip must be an MP4 or WebM video.");
  }
  if (file.size <= 0 || file.size > MAX_VIDEO_BYTES) {
    throw new Error("Gameplay clip must be 15 MB or smaller.");
  }
  const key = `videos/${crypto.randomUUID()}.${ext}`;
  await bucket.put(key, file.stream(), {
    httpMetadata: {
      contentType,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });
  return { url: `/media/${key}`, key, size: file.size, contentType };
}

export async function serveMediaFromR2(
  c: Context<{ Bindings: Env }>,
  key: string,
): Promise<Response> {
  if (!key || key.includes("..") || key.startsWith("/")) {
    return c.json({ error: "Invalid media key" }, 400);
  }

  const rangeHeader = c.req.header("range");
  const object = rangeHeader
    ? await c.env.MEDIA_BUCKET.get(key, { range: c.req.raw.headers })
    : await c.env.MEDIA_BUCKET.get(key);

  if (!object || !("body" in object)) {
    return c.json({ error: "Media not found" }, 404);
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  if (!headers.has("cache-control")) {
    headers.set("cache-control", "public, max-age=86400");
  }
  // Never execute uploaded media as active HTML/JS
  headers.set("x-content-type-options", "nosniff");

  if (rangeHeader && object.size > 0 && object.range && "offset" in object.range) {
    const offset = object.range.offset ?? 0;
    const length = object.range.length ?? object.size - offset;
    const end = Math.min(offset + length - 1, object.size - 1);
    headers.set("content-range", `bytes ${offset}-${end}/${object.size}`);
    headers.set("content-length", String(Math.max(0, end - offset + 1)));
    return new Response(object.body, { status: 206, headers });
  }

  headers.set("content-length", String(object.size));
  return new Response(object.body, { status: 200, headers });
}
