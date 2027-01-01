function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export async function renderSpaWithOg(
  request: Request,
  env: Env,
  meta: {
    title: string;
    description: string;
    image?: string;
    url: string;
  },
): Promise<Response> {
  // Static Assets redirects "/index.html" to "/", which would send visitors home
  const indexUrl = new URL("/", request.url);
  const assetResponse = await env.ASSETS.fetch(new Request(indexUrl, request));

  if (!assetResponse.ok) {
    return assetResponse;
  }

  const origin = new URL(request.url).origin;
  const absoluteImage = meta.image
    ? meta.image.startsWith("http")
      ? meta.image
      : `${origin}${meta.image}`
    : "";

  const ogTags = [
    `<meta property="og:site_name" content="Vibescade" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta property="og:url" content="${escapeHtmlAttr(meta.url)}" />`,
    absoluteImage
      ? `<meta property="og:image" content="${escapeHtmlAttr(absoluteImage)}" />`
      : "",
    `<meta name="twitter:card" content="${absoluteImage ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    absoluteImage
      ? `<meta name="twitter:image" content="${escapeHtmlAttr(absoluteImage)}" />`
      : "",
  ]
    .filter(Boolean)
    .join("\n    ");

  return new HTMLRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    // The homepage's own preview tags would otherwise come first and win
    .on('meta[property^="og:"], meta[name^="twitter:"]', {
      element(el) {
        el.remove();
      },
    })
    .on("head", {
      element(el) {
        el.append(`\n    ${ogTags}\n`, { html: true });
      },
    })
    .transform(assetResponse);
}
