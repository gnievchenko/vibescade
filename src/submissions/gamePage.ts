const MAX_BYTES = 256 * 1024;

export interface GamePage {
  title: string;
  tagline: string;
  imageUrl: string;
}

/** The start of the page is enough: titles and preview images sit in its head. */
async function readStart(res: Response): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = res.body!.getReader();
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.byteLength;
  }
  await reader.cancel();
  const start = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    start.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return start;
}

function decodeEntities(text: string): string {
  const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
  return text.replace(/&(?:#(\d{1,6})|#x([0-9a-f]{1,5})|(\w+));/gi, (all, dec, hex, name) => {
    if (name) return named[name.toLowerCase()] ?? all;
    const code = dec ? Number(dec) : parseInt(hex, 16);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
  });
}

/** Title, description and preview image a game's page gives for itself, or null if it is unreadable. */
export async function readGamePage(url: string): Promise<GamePage | null> {
  try {
    const res = await fetch(url, {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok || !res.body || !res.headers.get("Content-Type")?.includes("html")) {
      return null;
    }
    const pageUrl = res.url || url;
    const meta: Record<string, string> = {};
    let pageTitle = "";
    await new HTMLRewriter()
      .on("meta", {
        element(el) {
          const name = (el.getAttribute("property") ?? el.getAttribute("name"))?.toLowerCase();
          const content = el.getAttribute("content");
          if (name && content) meta[name] ??= content;
        },
      })
      .on("head > title", {
        text(chunk) {
          pageTitle += chunk.text;
        },
      })
      .transform(new Response(await readStart(res)))
      .arrayBuffer();

    const clean = (text: string | undefined, max: number) =>
      decodeEntities(text ?? "").replace(/\s+/g, " ").trim().slice(0, max);
    const image = decodeEntities(meta["og:image"] ?? meta["twitter:image"] ?? "");
    const imageUrl = image && URL.canParse(image, pageUrl) ? new URL(image, pageUrl).href : "";
    return {
      title: clean(meta["og:title"] ?? pageTitle, 80),
      tagline: clean(meta["og:description"] ?? meta.description, 140),
      imageUrl: imageUrl.startsWith("https:") ? imageUrl : "",
    };
  } catch {
    return null;
  }
}
