import type { Submission, SubmissionEdit, SubmittedGame } from "../../shared/types";

/** Address of the service that takes submissions for the static site. */
export const SUBMISSIONS_URL = import.meta.env.VITE_SUBMISSIONS_URL ?? "";

const TOKEN_KEY = "vibescade-review";
const OFFLINE = "We could not reach the server. Check your connection and try again.";

/** Thrown when the review sign-in is missing or has run out. */
export class SignedOutError extends Error {}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${SUBMISSIONS_URL}${path}`, init).catch(() => {
    throw new Error(OFFLINE);
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (res.status === 401) throw new SignedOutError(data.error);
  if (!res.ok) throw new Error(data.error || OFFLINE);
  return data;
}

/** Approved games. The hand-picked shelf still works when this cannot be reached. */
export async function fetchSubmittedGames(): Promise<SubmittedGame[]> {
  if (!SUBMISSIONS_URL) return [];
  try {
    const { games } = await request<{ games: SubmittedGame[] }>("/games", {
      signal: AbortSignal.timeout(3000),
    });
    return games;
  } catch {
    return [];
  }
}

/** XMLHttpRequest, because fetch cannot say how far an upload has got. */
function upload(
  path: string,
  file: File,
  uploadToken: string,
  onProgress: (sentBytes: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", `${SUBMISSIONS_URL}${path}`);
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.setRequestHeader("X-Upload-Token", uploadToken);
    xhr.upload.onprogress = (e) => onProgress(Math.min(e.loaded, file.size));
    xhr.onerror = () => reject(new Error(OFFLINE));
    xhr.onload = () => {
      if (xhr.status < 300) return resolve();
      let message = OFFLINE;
      try {
        message = JSON.parse(xhr.responseText).error ?? message;
      } catch {
        // Not our own error page
      }
      reject(new Error(message));
    };
    xhr.send(file);
  });
}

export async function sendSubmission(
  form: {
    gameUrl: string;
    socialUrl: string;
    website: string;
    video: File;
    cover: File | null;
    screenshots: File[];
    avatar: File | null;
  },
  onProgress: (percent: number) => void,
): Promise<void> {
  const { gameUrl, socialUrl, website, video, cover, screenshots, avatar } = form;
  const { id, uploadToken } = await request<{ id: string; uploadToken: string }>(
    "/submissions",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gameUrl, socialUrl, website }),
    },
  );
  // The clip goes last: its arrival puts the game in the review queue
  const files: [string, File][] = [
    ...(avatar ? [["avatar", avatar] as [string, File]] : []),
    ...(cover ? [["cover", cover] as [string, File]] : []),
    ...screenshots.map((file, i): [string, File] => [`screenshot${i + 1}`, file]),
    ["video", video],
  ];
  const total = files.reduce((sum, [, file]) => sum + file.size, 0);
  let done = 0;
  for (const [kind, file] of files) {
    await upload(`/submissions/${id}/${kind}`, file, uploadToken, (sent) =>
      onProgress(Math.round(((done + sent) / total) * 100)),
    );
    done += file.size;
  }
}

function getToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

export const isSignedIn = () => getToken() !== "";

export const signOut = () => localStorage.removeItem(TOKEN_KEY);

export async function signIn(password: string): Promise<void> {
  const { token } = await request<{ token: string }>("/review/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  localStorage.setItem(TOKEN_KEY, token);
}

/** Proves the review sign-in. The accounts service accepts it too, for comments. */
export const authorization = () => ({ Authorization: `Bearer ${getToken()}` });

export const fetchSubmissions = () =>
  request<{ submissions: Submission[] }>("/review/submissions", {
    headers: authorization(),
  }).then((res) => res.submissions);

export const updateSubmission = (
  id: string,
  changes: Partial<SubmissionEdit> & Pick<Submission, "status">,
) =>
  request<{ submission: Submission }>(`/review/submissions/${id}`, {
    method: "PATCH",
    headers: { ...authorization(), "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  }).then((res) => res.submission);

export const uploadThumbnail = (id: string, image: Blob) =>
  request<{ thumbnailUrl: string }>(`/review/submissions/${id}/thumbnail`, {
    method: "PUT",
    headers: { ...authorization(), "Content-Type": image.type },
    body: image,
  }).then((res) => res.thumbnailUrl);

export const deleteSubmission = (id: string) =>
  request<{ ok: boolean }>(`/review/submissions/${id}`, {
    method: "DELETE",
    headers: authorization(),
  });
