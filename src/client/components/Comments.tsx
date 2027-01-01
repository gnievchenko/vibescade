import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import type { GameComment } from "../../shared/types";
import {
  deleteComment,
  fetchComments,
  postComment,
  reportComment,
  useAccount,
} from "../lib/account";
import { GoogleButton } from "./SignIn";

const MAX_LENGTH = 1000;
const SMALL_BUTTON =
  "inline-flex min-h-11 items-center font-semibold text-lilac underline underline-offset-4 hover:text-sun";

export const formatDate = (time: number) =>
  new Date(time).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const messageOf = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong.");

/** What players say about a game. Left out while the accounts service cannot be reached. */
export const Comments: React.FC<{ slug: string; title: string }> = ({ slug, title }) => {
  const account = useAccount();
  const [comments, setComments] = useState<GameComment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const ready = account.state === "in" || account.state === "out";

  // Again after signing out, because that changes whose comments are theirs
  useEffect(() => {
    if (!ready) return;
    let current = true;
    setFailed(false);
    fetchComments(slug)
      .then((list) => current && setComments(list))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [slug, ready, account.state]);

  if (!ready) return null;
  return (
    <section aria-labelledby="comments-title" className="mt-10">
      <h2 id="comments-title" className="heading text-3xl">
        Comments
      </h2>
      {account.state === "in" ? (
        <CommentForm
          slug={slug}
          title={title}
          nickname={account.nickname}
          onPosted={(comment) => setComments((list) => [comment, ...(list ?? [])])}
        />
      ) : (
        <div className="panel mt-4 flex flex-wrap items-center justify-between gap-4 p-5">
          <p className="text-[17px]">Played it? Sign in to say what you think.</p>
          <GoogleButton />
        </div>
      )}

      {failed ? (
        <p className="mt-6 text-lilac">The comments did not load. Try again in a moment.</p>
      ) : !comments ? (
        <Loader2 aria-label="Loading" className="mt-6 h-6 w-6 animate-spin text-aqua" />
      ) : comments.length === 0 ? (
        <p className="mt-6 text-lilac">No comments yet.</p>
      ) : (
        <ul className="mt-6 space-y-5">
          {comments.map((comment) => (
            <Comment
              key={comment.id}
              comment={comment}
              canReport={account.state === "in"}
              onDeleted={() => setComments((list) => list!.filter((c) => c.id !== comment.id))}
            />
          ))}
        </ul>
      )}
    </section>
  );
};

const CommentForm: React.FC<{
  slug: string;
  title: string;
  nickname: string;
  onPosted: (comment: GameComment) => void;
}> = ({ slug, title, nickname, onPosted }) => {
  const [body, setBody] = useState("");
  const [newNickname, setNewNickname] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      onPosted(await postComment(slug, body, newNickname));
      setBody("");
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  return (
    <form onSubmit={handleSubmit} className="panel mt-4 space-y-4 p-5">
      {!nickname && (
        <div>
          <label htmlFor="comment-nickname" className="label">
            Pick a nickname
          </label>
          <input
            id="comment-nickname"
            type="text"
            required
            minLength={2}
            maxLength={20}
            autoComplete="nickname"
            aria-describedby="comment-nickname-note"
            value={newNickname}
            onChange={(e) => setNewNickname(e.target.value)}
            className="field mt-1.5 max-w-xs"
          />
          <p id="comment-nickname-note" className="mt-1.5 text-lilac">
            Everyone sees it next to your comments, and it can’t be changed later.
          </p>
        </div>
      )}
      <div>
        <label htmlFor="comment-body" className="label">
          {nickname ? `Comment as ${nickname}` : "Your comment"}
        </label>
        <textarea
          id="comment-body"
          rows={3}
          required
          maxLength={MAX_LENGTH}
          placeholder={`What did you think of ${title}?`}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="field mt-1.5"
        />
      </div>
      {error && (
        <p role="alert" className="bg-hot px-4 py-3 font-semibold text-night">
          {error}
        </p>
      )}
      <button type="submit" disabled={busy} className="btn btn-hot">
        Post comment
      </button>
    </form>
  );
};

const Comment: React.FC<{
  comment: GameComment;
  canReport: boolean;
  onDeleted: () => void;
}> = ({ comment, canReport, onDeleted }) => {
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState("");

  const run = (action: () => Promise<unknown>, done: () => void) =>
    action()
      .then(done)
      .catch((err) => setNote(messageOf(err)));

  return (
    <li className="border-l-4 border-aqua pl-4">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className="break-words font-semibold text-sun">{comment.nickname}</span>
        <span className="text-sm text-lilac">{formatDate(comment.createdAt)}</span>
      </p>
      <p className="mt-1 max-w-[70ch] whitespace-pre-line break-words text-[17px]">
        {comment.body}
      </p>
      {comment.mine ? (
        <button
          type="button"
          onClick={() =>
            confirming ? run(() => deleteComment(comment.id), onDeleted) : setConfirming(true)
          }
          className={SMALL_BUTTON}
        >
          {confirming ? "Really delete it?" : "Delete"}
        </button>
      ) : (
        canReport &&
        !note && (
          <button
            type="button"
            onClick={() =>
              run(
                () => reportComment(comment.id),
                () => setNote("Thanks, we will take a look."),
              )
            }
            className={SMALL_BUTTON}
          >
            Report
          </button>
        )
      )}
      {note && (
        <p role="status" className="py-2 text-aqua">
          {note}
        </p>
      )}
    </li>
  );
};
