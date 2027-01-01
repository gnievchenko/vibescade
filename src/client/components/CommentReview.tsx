import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import type { ReviewComment } from "../../shared/types";
import { fetchReviewComments, reviewComment } from "../lib/account";
import { formatDate } from "./Comments";

/** The newest comments on the review page, reported ones first. */
export const CommentReview: React.FC<{ onError: (err: unknown) => void }> = ({ onError }) => {
  const [comments, setComments] = useState<ReviewComment[] | null>(null);
  /** The comment whose writer is about to be blocked. */
  const [blocking, setBlocking] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchReviewComments().then(setComments).catch(onError);
  }, [onError]);

  const act = async (comment: ReviewComment, action: "keep" | "block" | "delete") => {
    setBusy(true);
    try {
      await reviewComment(comment.id, action);
      setComments((list) =>
        action === "keep"
          ? list!.map((c) => (c.id === comment.id ? { ...c, reports: 0 } : c))
          : list!.filter((c) =>
              action === "block" ? c.nickname !== comment.nickname : c.id !== comment.id,
            ),
      );
    } catch (err) {
      onError(err);
    }
    setBlocking("");
    setBusy(false);
  };

  if (!comments) return <Loader2 aria-label="Loading" className="h-7 w-7 animate-spin text-aqua" />;
  if (comments.length === 0) {
    return <p className="panel p-10 text-center text-lilac">Nobody has commented yet.</p>;
  }
  return (
    <ul className="space-y-6">
      {comments.map((comment) => (
        <li key={comment.id} className="panel p-5">
          <p className="flex flex-wrap items-baseline gap-x-3">
            <span className="font-semibold text-sun">{comment.nickname}</span>
            <span className="text-lilac">
              on{" "}
              <Link
                to={`/games/${comment.slug}`}
                className="underline underline-offset-4 hover:text-sun"
              >
                {comment.slug}
              </Link>
              , {formatDate(comment.createdAt)}
            </span>
            {comment.reports > 0 && (
              <span className="bg-hot px-2 font-semibold text-night">
                Reported by {comment.reports}
              </span>
            )}
          </p>
          <p className="mt-2 whitespace-pre-line break-words text-[17px]">{comment.body}</p>
          <div className="mt-4 flex flex-wrap gap-4">
            {comment.reports > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => act(comment, "keep")}
                className="btn btn-dark"
              >
                It’s fine, keep it
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => act(comment, "delete")}
              className="btn btn-dark"
            >
              Delete comment
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                blocking === comment.id ? act(comment, "block") : setBlocking(comment.id)
              }
              className="btn btn-dark"
            >
              {blocking === comment.id
                ? "Really block them and delete all their comments?"
                : `Block ${comment.nickname}`}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
};
