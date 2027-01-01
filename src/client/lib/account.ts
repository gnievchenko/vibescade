import { useSyncExternalStore } from "react";
import type { GameComment, ReviewComment } from "../../shared/types";
import { getMyGames, replaceFavourites, setFavourite } from "./myGames";
import { authorization, SignedOutError } from "./submissions";

/** Address of the service that keeps accounts and comments for the static site. */
export const ACCOUNTS_URL = import.meta.env.VITE_ACCOUNTS_URL ?? "";

interface Account {
  /** "off" when this site has no accounts, or the service cannot be reached. */
  state: "loading" | "off" | "out" | "in";
  /** Empty until they pick one with their first comment. */
  nickname: string;
}

const OFFLINE = "We could not reach the server. Check your connection and try again.";

let account: Account = { state: ACCOUNTS_URL ? "loading" : "off", nickname: "" };
const listeners = new Set<() => void>();

function setAccount(next: Account) {
  account = next;
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useAccount = () => useSyncExternalStore(subscribe, () => account);

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
  headers?: Record<string, string>,
): Promise<T> {
  const res = await fetch(`${ACCOUNTS_URL}${path}`, {
    method,
    credentials: "include",
    headers: { ...headers, ...(body ? { "Content-Type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error(OFFLINE);
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    // The review page has a sign-in of its own
    if (res.status === 401 && headers) throw new SignedOutError(data.error);
    if (res.status === 401) leaveAccount(getMyGames().favourites);
    throw new Error(data.error || OFFLINE);
  }
  return data;
}

function leaveAccount(favourites: string[]) {
  replaceFavourites(favourites, false);
  setAccount({ state: "out", nickname: "" });
}

async function load() {
  if (!ACCOUNTS_URL) return;
  try {
    const { user } = await request<{
      user: { nickname: string | null; favourites: string[] } | null;
    }>("GET", "/me");
    if (!user) return leaveAccount(getMyGames().favourites);
    const { favourites, synced } = getMyGames();
    if (synced || favourites.length === 0) {
      replaceFavourites(user.favourites, true);
    } else {
      // Just signed in, so the stars from before come along
      const merged = await request<{ favourites: string[] }>("POST", "/favourites", {
        slugs: favourites.slice(0, 500),
      });
      replaceFavourites(merged.favourites, true);
    }
    setAccount({ state: "in", nickname: user.nickname ?? "" });
  } catch {
    setAccount({ state: "off", nickname: "" });
  }
}

const loaded = load();

/** Stars a game in this browser, and in the account of someone who is signed in. */
export async function starGame(slug: string, on: boolean) {
  setFavourite(slug, on);
  await loaded;
  if (account.state !== "in") return;
  // Loading may have just put back the list from before this press
  if (getMyGames().favourites.includes(slug) !== on) setFavourite(slug, on);
  try {
    await request(on ? "PUT" : "DELETE", `/favourites/${slug}`);
  } catch {
    setFavourite(slug, !on);
  }
}

/** Where the sign-in button leads. `returnTo` is the page of this site to come back to. */
export const getSignInUrl = (returnTo: string) =>
  `${ACCOUNTS_URL}/login?return=${encodeURIComponent(returnTo)}`;

/** The stars stay in the account, so a shared computer forgets them. */
export async function signOutOfAccount() {
  await request("POST", "/logout");
  leaveAccount([]);
}

export async function deleteAccount() {
  await request("DELETE", "/me");
  leaveAccount([]);
}

export const fetchComments = (slug: string) =>
  request<{ comments: GameComment[] }>(
    "GET",
    `/comments?slug=${encodeURIComponent(slug)}`,
  ).then((res) => res.comments);

export async function postComment(slug: string, body: string, nickname: string) {
  const { comment } = await request<{ comment: GameComment }>("POST", "/comments", {
    slug,
    body,
    nickname,
  });
  setAccount({ state: "in", nickname: comment.nickname });
  return comment;
}

export const deleteComment = (id: string) => request("DELETE", `/comments/${id}`);

export const reportComment = (id: string) => request("POST", `/comments/${id}/report`);

export const fetchReviewComments = () =>
  request<{ comments: ReviewComment[] }>(
    "GET",
    "/review/comments",
    undefined,
    authorization(),
  ).then((res) => res.comments);

export const reviewComment = (id: string, action: "keep" | "block" | "delete") =>
  action === "delete"
    ? request("DELETE", `/review/comments/${id}`, undefined, authorization())
    : request("POST", `/review/comments/${id}/${action}`, undefined, authorization());
