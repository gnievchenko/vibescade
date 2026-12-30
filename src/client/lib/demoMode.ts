/** True in the static demo build (`npm run build:demo`), which has no server. */
export const IS_DEMO = import.meta.env.MODE === "demo";

/** Live: tracked redirect to the external game. Demo: an explainer page. */
export function getPlayUrl(slug: string): string {
  return IS_DEMO ? `#/play/${slug}` : `/play/${slug}`;
}

export const PLAY_LINK_TARGET = IS_DEMO ? undefined : "_blank";
