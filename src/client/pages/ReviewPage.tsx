import React, { useCallback, useEffect, useRef, useState } from "react";
import { Camera, ExternalLink, Loader2, Lock } from "lucide-react";
import {
  GAME_CATEGORIES,
  MAX_DESCRIPTION_LENGTH,
  type GameCategoryId,
  type GameStatus,
  type Submission,
  type SubmissionEdit,
} from "../../shared/types";
import { ControlsPicker } from "../components/ControlsPicker";
import { CreatorAvatar } from "../components/CreatorAvatar";
import { GameBox } from "../components/GameBox";
import { PageHeader } from "../components/PageHeader";
import { api } from "../lib/api";
import {
  deleteSubmission,
  fetchSubmissions,
  isSignedIn,
  SignedOutError,
  signIn,
  signOut,
  updateSubmission,
  uploadThumbnail,
} from "../lib/submissions";

const TABS: { status: GameStatus; label: string; empty: string }[] = [
  { status: "pending", label: "Waiting", empty: "Nothing is waiting for you." },
  { status: "published", label: "On the site", empty: "No submitted games are on the site yet." },
  { status: "rejected", label: "Turned down", empty: "You have not turned anything down." },
];

/** Where the owner approves submitted games. The service checks the password, not this page. */
export const ReviewPage: React.FC = () => {
  const [signedIn, setSignedIn] = useState(isSignedIn);
  const [submissions, setSubmissions] = useState<Submission[] | null>(null);
  const [tab, setTab] = useState<GameStatus>("pending");
  const [message, setMessage] = useState("");

  const handleError = useCallback((err: unknown) => {
    if (err instanceof SignedOutError) {
      signOut();
      setSignedIn(false);
      setSubmissions(null);
    }
    setMessage(err instanceof Error ? err.message : "Something went wrong.");
  }, []);

  useEffect(() => {
    if (signedIn) fetchSubmissions().then(setSubmissions).catch(handleError);
  }, [signedIn, handleError]);

  if (!signedIn) {
    return (
      <SignIn
        notice={message}
        onSignedIn={() => {
          setMessage("");
          setSignedIn(true);
        }}
      />
    );
  }

  const shown = submissions?.filter((item) => item.status === tab) ?? [];

  return (
    <div className="mx-auto max-w-[1000px] space-y-7 px-5 py-10">
      <PageHeader title="Review games" intro="Only games you approve show up on the site.">
        <button
          type="button"
          className="btn btn-dark"
          onClick={() => {
            signOut();
            setMessage("");
            setSubmissions(null);
            setSignedIn(false);
          }}
        >
          Sign out
        </button>
      </PageHeader>

      <div className="flex flex-wrap gap-2">
        {TABS.map(({ status, label }) => (
          <button
            key={status}
            type="button"
            aria-pressed={tab === status}
            onClick={() => {
              setTab(status);
              setMessage("");
            }}
            className={`chip ${tab === status ? "chip-on" : ""}`}
          >
            {label}
            <span>{submissions?.filter((item) => item.status === status).length ?? ""}</span>
          </button>
        ))}
      </div>

      {message && (
        <p role="status" className="bg-aqua px-4 py-3 font-semibold text-night">
          {message}
        </p>
      )}

      {!submissions ? (
        !message && <Loader2 aria-label="Loading" className="h-7 w-7 animate-spin text-aqua" />
      ) : shown.length === 0 ? (
        <p className="panel p-10 text-center text-lilac">
          {TABS.find((item) => item.status === tab)!.empty}
        </p>
      ) : (
        <div className="space-y-9">
          {shown.map((item) => (
            <ReviewCard
              key={item.id}
              submission={item}
              onSignedOut={handleError}
              onSaved={(saved, text) => {
                setSubmissions((all) => all!.map((s) => (s.id === saved.id ? saved : s)));
                setMessage(text);
              }}
              onDeleted={() => {
                setSubmissions((all) => all!.filter((s) => s.id !== item.id));
                setMessage("Deleted.");
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const SignIn: React.FC<{ notice: string; onSignedIn: () => void }> = ({
  notice,
  onSignedIn,
}) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(notice);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(password);
      onSignedIn();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setBusy(false);
    }
  };

  // The password must not travel from a page someone could have tampered with
  if (location.protocol !== "https:" && location.hostname !== "localhost") {
    return (
      <div className="px-5 py-14">
        <p className="panel mx-auto max-w-md p-8">
          Reviewing works over a secure connection only.{" "}
          <a href={location.href.replace("http:", "https:")} className="underline underline-offset-4">
            Open the secure page
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="px-5 py-14">
      <form onSubmit={handleSubmit} className="panel mx-auto max-w-md space-y-5 p-8">
        <h1 className="heading text-4xl text-sun">Review games</h1>
        <div>
          <label htmlFor="review-password" className="label">
            Password
          </label>
          <input
            id="review-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="field mt-1.5"
          />
        </div>
        {error && (
          <p role="alert" className="bg-hot px-4 py-3 font-semibold text-night">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="btn btn-hot">
          <Lock aria-hidden="true" className="h-4 w-4" />
          Sign in
        </button>
      </form>
    </div>
  );
};

const ReviewCard: React.FC<{
  submission: Submission;
  onSaved: (submission: Submission, message: string) => void;
  onDeleted: () => void;
  onSignedOut: (err: SignedOutError) => void;
}> = ({ submission, onSaved, onDeleted, onSignedOut }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [edit, setEdit] = useState<SubmissionEdit>(submission);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [sameHandle, setSameHandle] = useState("");
  const { id, status } = submission;

  // A shared handle puts the game on that creator's page, so the reviewer should know
  useEffect(() => {
    let current = true;
    const handle = edit.handle.trim().replace(/^@/, "").toLowerCase();
    api
      .getCreators()
      .then(({ creators }) => {
        const match = creators.find((creator) => creator.handle.toLowerCase() === handle);
        if (current) setSameHandle(match?.displayName ?? "");
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [edit.handle]);

  const set = <K extends keyof SubmissionEdit>(key: K, value: SubmissionEdit[K]) =>
    setEdit((now) => ({ ...now, [key]: value }));

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      if (err instanceof SignedOutError) return onSignedOut(err);
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
    setBusy(false);
  };

  const save = (nextStatus: GameStatus, message: string) =>
    run(async () => {
      const {
        title, tagline, description, gameUrl, category, moreCategories, controls,
        landscape, thumbnailUrl, useCover, handle, displayName, socialUrl,
      } = edit;
      const saved = await updateSubmission(id, {
        title, tagline, description, gameUrl, category, moreCategories, controls,
        landscape, thumbnailUrl, useCover, handle, displayName, socialUrl,
        status: nextStatus,
      });
      setEdit(saved);
      onSaved(saved, message);
    });

  const captureCover = () =>
    run(async () => {
      const video = videoRef.current!;
      if (!video.videoWidth) throw new Error("Wait for the video to load first.");
      video.pause();
      const scale = Math.min(1, 1280 / video.videoWidth);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      canvas.getContext("2d")!.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.85),
      );
      if (!image) throw new Error("Could not take a picture from this video.");
      set("thumbnailUrl", await uploadThumbnail(id, image));
    });

  const textField = (
    key: "title" | "tagline" | "gameUrl" | "handle" | "displayName" | "socialUrl",
    label: string,
    maxLength?: number,
  ) => (
    <div>
      <label htmlFor={`${key}-${id}`} className="label">
        {label}
      </label>
      <input
        id={`${key}-${id}`}
        type="text"
        maxLength={maxLength}
        value={edit[key]}
        onChange={(e) => set(key, e.target.value)}
        className="field mt-1.5"
      />
    </div>
  );

  const name = edit.title || "Untitled game";
  const about = edit.description.trim();
  const sameText = about !== "" && about.toLowerCase() === edit.tagline.trim().toLowerCase();

  return (
    <article aria-label={name} className="panel space-y-6 p-5 sm:p-7">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <h2 className="heading mr-auto min-w-0 break-words text-3xl">{name}</h2>
        {[
          [submission.gameUrl, "Play the game"],
          [submission.socialUrl, "Creator’s profile"],
        ].map(([url, label]) => (
          <a
            key={label}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4 hover:text-sun"
          >
            {label}
            <ExternalLink aria-hidden="true" className="h-4 w-4" />
          </a>
        ))}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <span className="label">Gameplay video</span>
          <video
            ref={videoRef}
            src={submission.videoUrl}
            crossOrigin="anonymous"
            controls
            muted
            loop
            playsInline
            preload="auto"
            className="mt-1.5 aspect-video w-full bg-void"
          />
        </div>
        <div>
          <span className="label">Main picture</span>
          {edit.thumbnailUrl ? (
            <img
              src={edit.thumbnailUrl}
              alt="Main picture"
              className="mt-1.5 aspect-video w-full bg-void object-cover"
            />
          ) : (
            <p className="mt-1.5 flex aspect-video items-center justify-center bg-night p-5 text-center text-lilac">
              No picture yet. Use a screenshot below, or pause the video on a good moment.
            </p>
          )}
          <button type="button" disabled={busy} onClick={captureCover} className="btn btn-dark mt-3">
            <Camera aria-hidden="true" className="h-4 w-4" />
            Use this moment of the video
          </button>
        </div>
      </div>

      <div>
        <span className="label">On the shelf</span>
        <div className="mt-1.5 flex flex-wrap items-start gap-x-6 gap-y-4">
          <div className="w-[190px] shrink-0">
            <GameBox
              game={{
                ...edit,
                slug: submission.slug ?? "",
                title: name,
                coverUrl: edit.useCover ? submission.coverUrl : "",
              }}
            />
          </div>
          <div className="min-w-0 flex-[1_1_240px]">
            {submission.coverUrl ? (
              <>
                <p className="text-lilac">
                  The creator sent a cover.{" "}
                  <a
                    href={submission.coverUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-4 hover:text-sun"
                  >
                    Open it full size
                  </a>
                </p>
                <button
                  type="button"
                  onClick={() => set("useCover", !edit.useCover)}
                  className="btn btn-dark mt-3"
                >
                  {edit.useCover ? "Use the plain box instead" : "Use the creator’s cover"}
                </button>
              </>
            ) : (
              <p className="text-lilac">
                No cover came with this game, so it gets the plain box with the main picture.
              </p>
            )}
          </div>
        </div>
      </div>

      <div>
        <span className="label">Screenshots for making a cover</span>
        {submission.screenshotUrls.length === 0 ? (
          <p className="mt-1.5 text-lilac">None came with this game.</p>
        ) : (
          <div className="mt-1.5 grid gap-5 sm:grid-cols-2">
            {submission.screenshotUrls.map((url, i) => (
              <div key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer" title="Open full size">
                  <img
                    src={url}
                    alt={`Screenshot ${i + 1}, opens full size`}
                    className="aspect-video w-full bg-void object-contain"
                  />
                </a>
                <button
                  type="button"
                  disabled={busy || edit.thumbnailUrl === url}
                  onClick={() => set("thumbnailUrl", url)}
                  className="btn btn-dark mt-3"
                >
                  {edit.thumbnailUrl === url ? "This is the main picture" : "Use as the main picture"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {textField("title", "Title", 80)}
      {textField("tagline", "One-line description", 140)}
      <div>
        <label htmlFor={`description-${id}`} className="label">
          About this game, with its controls
        </label>
        <textarea
          id={`description-${id}`}
          rows={6}
          maxLength={MAX_DESCRIPTION_LENGTH}
          value={edit.description}
          onChange={(e) => set("description", e.target.value)}
          className="field mt-1.5"
        />
        {(!about || sameText) && (
          <p className="mt-1.5 font-semibold text-sun">
            {sameText
              ? "This repeats the one-line description. Say more here, or leave it empty."
              : "Empty, so the game’s page has no About section."}
          </p>
        )}
      </div>

      <ControlsPicker
        value={edit}
        onChange={(value) => setEdit((now) => ({ ...now, ...value }))}
      >
        {edit.controls.length === 0 && (
          <p className="mt-1.5 font-semibold text-sun">
            Nothing picked, so the game has no device label and is not under Mobile-friendly.
          </p>
        )}
      </ControlsPicker>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor={`category-${id}`} className="label">
            Main category
          </label>
          <select
            id={`category-${id}`}
            value={edit.category}
            onChange={(e) => {
              const category = e.target.value as GameCategoryId;
              setEdit((now) => ({
                ...now,
                category,
                moreCategories: now.moreCategories.filter((item) => item !== category),
              }));
            }}
            className="field mt-1.5"
          >
            {GAME_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        {textField("gameUrl", "Game link")}
      </div>

      <fieldset>
        <legend className="label">Also show under (optional)</legend>
        <div className="mt-1.5 flex flex-wrap gap-2">
          {GAME_CATEGORIES.filter((item) => item.id !== edit.category).map((item) => {
            const on = edit.moreCategories.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  set(
                    "moreCategories",
                    on
                      ? edit.moreCategories.filter((other) => other !== item.id)
                      : [...edit.moreCategories, item.id],
                  )
                }
                className={`chip ${on ? "chip-on" : ""}`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-start gap-5">
        <CreatorAvatar
          handle={edit.handle}
          displayName={edit.displayName}
          avatarUrl={submission.avatarUrl}
          size="lg"
        />
        <div className="grid min-w-0 flex-[1_1_320px] gap-5 sm:grid-cols-2">
          {textField("displayName", "Creator’s name", 60)}
          {textField("handle", "Handle")}
          <div className="sm:col-span-2">{textField("socialUrl", "Social link")}</div>
          {sameHandle && status !== "published" && (
            <p className="text-sun sm:col-span-2">
              {sameHandle} already uses this handle on the site, so the game will be listed under
              them. Change the handle if this is someone else.
            </p>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="bg-hot px-4 py-3 font-semibold text-night">
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-4">
        {status === "published" ? (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => save("published", `Saved ${name}.`)}
              className="btn btn-hot"
            >
              Save changes
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => save("pending", `${name} is off the site and back in Waiting.`)}
              className="btn btn-dark"
            >
              Take off the site
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => save("published", `${name} is on the site.`)}
              className="btn btn-hot"
            >
              Put it on the site
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => save(status, `Saved ${name}.`)}
              className="btn btn-dark"
            >
              Save for later
            </button>
            {status === "pending" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => save("rejected", `Turned down ${name}.`)}
                className="btn btn-dark"
              >
                Turn down
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  confirming
                    ? run(async () => {
                        await deleteSubmission(id);
                        onDeleted();
                      })
                    : setConfirming(true)
                }
                className="btn btn-dark"
              >
                {confirming ? "Really delete it for good?" : "Delete"}
              </button>
            )}
          </>
        )}
      </div>
    </article>
  );
};
