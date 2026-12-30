import type {
  AdminOverviewPayload,
  CreatorDetailPayload,
  CreatorSummary,
  GameItem,
  HomePayload,
} from "../../shared/types";
import { demoApi } from "./demoApi";
import { IS_DEMO } from "./demoMode";

async function requestJson<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(url, {
    credentials: "same-origin",
    ...init,
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

const liveApi = {
  getConfig: () =>
    requestJson<{ appName: string; turnstileSiteKey: string }>("/api/config"),

  getHome: () => requestJson<HomePayload>("/api/home"),

  getGames: (params: { category?: string; q?: string; sort?: string }) => {
    const sp = new URLSearchParams();
    if (params.category) sp.set("category", params.category);
    if (params.q) sp.set("q", params.q);
    if (params.sort) sp.set("sort", params.sort);
    const qs = sp.toString();
    return requestJson<{ games: GameItem[] }>(`/api/games${qs ? `?${qs}` : ""}`);
  },

  getGame: (slug: string) =>
    requestJson<{ game: GameItem; related: GameItem[] }>(
      `/api/games/${encodeURIComponent(slug)}`,
    ),

  toggleUpvote: (slug: string) =>
    requestJson<{ upvoted: boolean; upvoteCount: number }>(
      `/api/games/${encodeURIComponent(slug)}/upvote`,
      { method: "POST" },
    ),

  getCreators: () => requestJson<{ creators: CreatorSummary[] }>("/api/creators"),

  getCreator: (handle: string) =>
    requestJson<CreatorDetailPayload>(
      `/api/creators/${encodeURIComponent(handle)}`,
    ),

  uploadMedia: async (file: File, kind: "thumbnail" | "video") => {
    const form = new FormData();
    form.set("kind", kind);
    form.set("file", file);
    return requestJson<{ url: string; key: string; size: number }>("/api/uploads", {
      method: "POST",
      body: form,
    });
  },

  submitGame: (payload: {
    title: string;
    tagline: string;
    description: string;
    category: string;
    gameUrl: string;
    thumbnailUrl: string;
    videoUrl: string;
    creatorHandle: string;
    creatorDisplayName: string;
    creatorSocialUrl: string;
    submitterNote: string;
    website_hp: string;
    turnstileToken?: string;
  }) =>
    requestJson<{ ok: boolean; id: string; slug: string; status: string }>(
      "/api/submissions",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    ),

  // Admin APIs
  adminMe: () => requestJson<{ authenticated: boolean }>("/api/admin/me"),

  adminLogin: (password: string) =>
    requestJson<{ authenticated: boolean }>("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }),

  adminLogout: () =>
    requestJson<{ ok: boolean }>("/api/admin/logout", { method: "POST" }),

  adminOverview: () => requestJson<AdminOverviewPayload>("/api/admin/overview"),

  adminUpdateGame: (
    id: string,
    patch: {
      title?: string;
      tagline?: string;
      description?: string;
      gameUrl?: string;
      category?: string;
      thumbnailUrl?: string;
      videoUrl?: string;
      status?: "pending" | "published" | "rejected";
      isFeatured?: boolean;
    },
  ) =>
    requestJson<{ ok: boolean }>(`/api/admin/games/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }),

  adminDeleteGame: (id: string) =>
    requestJson<{ ok: boolean }>(`/api/admin/games/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),

  adminUpdateCreator: (
    id: string,
    patch: {
      displayName?: string;
      bio?: string;
      socialUrl?: string;
      websiteUrl?: string;
      avatarUrl?: string;
    },
  ) =>
    requestJson<{ ok: boolean }>(
      `/api/admin/creators/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      },
    ),

  adminMergeCreators: (sourceId: string, targetId: string) =>
    requestJson<{ ok: boolean }>("/api/admin/creators/merge", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId, targetId }),
    }),
};

export type Api = typeof liveApi;

/** The static demo build answers every call in the browser from sample data. */
export const api: Api = IS_DEMO ? demoApi : liveApi;
