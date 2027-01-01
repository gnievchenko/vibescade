import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, ExternalLink, Share2 } from "lucide-react";
import {
  getCategoryMeta,
  getGameCategories,
  MIN_COUNT_SHOWN,
  type GameItem,
} from "../../shared/types";
import { api } from "../lib/api";
import { Comments } from "../components/Comments";
import { ControlsNote } from "../components/ControlsNote";
import { CreatorAvatar } from "../components/CreatorAvatar";
import { CategoryIcon, getCategoryColor } from "../components/CategoryIcon";
import { FavouriteButton } from "../components/FavouriteButton";
import { GameCard } from "../components/GameCard";
import { NotFoundPanel } from "../components/NotFoundPanel";
import { PlayLink } from "../components/PlayLink";
import { placeInArcade } from "../components/ScrollToTop";
import { UpvoteButton } from "../components/UpvoteButton";

export const GameDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [game, setGame] = useState<GameItem | null>(null);
  const [related, setRelated] = useState<GameItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getGame(slug)
      .then((res) => {
        if (!cancelled) {
          setGame(res.game);
          setRelated(res.related);
        }
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Game not found");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const handleUpvoteChange = (
    _slug: string,
    upvotedByMe: boolean,
    upvoteCount: number,
  ) => setGame((prev) => (prev ? { ...prev, upvotedByMe, upvoteCount } : prev));

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1280px] px-5 py-8 motion-safe:animate-pulse">
        <div className="aspect-video max-w-4xl bg-panel" />
      </div>
    );
  }

  if (error || !game) {
    return (
      <NotFoundPanel
        title="Game not found"
        message={error || "This game may have been removed or is still pending review."}
        backTo="/"
        backLabel="Back to the arcade"
      />
    );
  }

  let gameHost = "";
  try {
    gameHost = new URL(game.gameUrl).hostname.replace(/^www\./, "");
  } catch {
    gameHost = game.gameUrl;
  }

  return (
    <div className="mx-auto max-w-[1280px] px-5 py-6">
      <Link
        {...placeInArcade()}
        className="inline-flex min-h-11 items-center gap-2 font-semibold hover:text-sun"
      >
        <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        Back to the arcade
      </Link>

      <div className="mt-3 grid items-start gap-8 lg:grid-cols-12 lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-span-8">
          {/* TV set playing the gameplay clip */}
          <div className="bg-ink p-3 shadow-[10px_12px_0_#0b041899] sm:p-5">
            {game.xVideoPostId ? (
              <iframe
                src={`https://twitter.com/i/videos/tweet/${game.xVideoPostId}`}
                title={`${game.title} video on X`}
                allow="autoplay; fullscreen"
                allowFullScreen
                scrolling="no"
                className="block aspect-video w-full border-0 bg-black"
              />
            ) : game.videoUrl ? (
              <video
                src={game.videoUrl}
                poster={game.thumbnailUrl}
                controls
                autoPlay
                muted
                loop
                playsInline
                className="aspect-video w-full bg-black object-cover"
              />
            ) : (
              <img
                src={game.thumbnailUrl}
                alt={game.title}
                className="aspect-video w-full object-cover"
              />
            )}
          </div>
        </div>

        <aside className="space-y-7 lg:col-span-4 lg:row-span-2">
          <div className="panel p-6">
            <div className="flex flex-wrap gap-2">
              {getGameCategories(game).map((id) => (
                <Link
                  key={id}
                  to={`/?category=${id}`}
                  className={`inline-flex items-center gap-2 px-3 py-1 font-semibold text-night hover:brightness-110 ${getCategoryColor(id)}`}
                >
                  <CategoryIcon category={id} className="h-4 w-4" />
                  {getCategoryMeta(id).label}
                </Link>
              ))}
              {game.isFeatured && (
                <span className="bg-panel px-3 py-1 font-semibold text-sun">Featured</span>
              )}
            </div>

            <h1 className="heading mt-4 text-[clamp(34px,4vw,44px)] text-sun">
              {game.title}
            </h1>
            <p className="mt-3 text-[17px]">{game.tagline}</p>

            <PlayLink
              game={game}
              onPlay={() =>
                setGame((prev) =>
                  prev ? { ...prev, playCount: prev.playCount + 1 } : prev,
                )
              }
              className="btn btn-hot mt-6 flex min-h-[58px] w-full text-2xl"
            >
              Play now
            </PlayLink>
            <p className="mt-3 text-center text-lilac">
              Opens <span className="text-white">{gameHost}</span> in a new tab
            </p>
            <ControlsNote game={game} detailed className="mt-1 justify-center" />

            <div className="mt-5 grid grid-cols-2 gap-3">
              <UpvoteButton labelled game={game} onUpvoteChange={handleUpvoteChange} />
              <FavouriteButton game={game} />
              <button
                type="button"
                onClick={handleCopyShare}
                className="btn btn-dark col-span-2"
              >
                {copied ? (
                  <>
                    <Check aria-hidden="true" className="h-4 w-4 text-aqua" />
                    Link copied
                  </>
                ) : (
                  <>
                    <Share2 aria-hidden="true" className="h-4 w-4" />
                    Share
                  </>
                )}
              </button>
            </div>

            {Math.max(game.playCount, game.upvoteCount) >= MIN_COUNT_SHOWN && (
            <dl className="mt-6 space-y-3 bg-void p-4 font-pixel text-[13px]">
              {game.playCount >= MIN_COUNT_SHOWN && (
                <div className="flex justify-between gap-3 text-aqua">
                  <dt>Plays</dt>
                  <dd>{game.playCount.toLocaleString("en-US")}</dd>
                </div>
              )}
              {game.upvoteCount >= MIN_COUNT_SHOWN && (
                <div className="flex justify-between gap-3 text-sun">
                  <dt>Upvotes</dt>
                  <dd>{game.upvoteCount.toLocaleString("en-US")}</dd>
                </div>
              )}
            </dl>
            )}
          </div>

          <div className="panel p-6">
            <Link
              to={`/creators/${game.creator.handle}`}
              className="group flex items-center gap-4"
            >
              <CreatorAvatar
                handle={game.creator.handle}
                displayName={game.creator.displayName}
                avatarUrl={game.creator.avatarUrl}
              />
              <span className="min-w-0">
                <span className="block text-lilac">Made by</span>
                <span className="block truncate text-xl font-semibold group-hover:text-sun">
                  {game.creator.displayName}
                </span>
              </span>
            </Link>
            <div className="mt-3 flex flex-col items-start">
              {[
                {
                  url: game.creator.socialUrl,
                  label: `Follow @${game.creator.handle}`,
                },
                {
                  url: game.creator.websiteUrl,
                  label: `${game.creator.displayName}’s website`,
                },
              ]
                .filter((link) => link.url)
                .map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4 hover:text-sun"
                  >
                    {link.label}
                    <ExternalLink aria-hidden="true" className="h-4 w-4 shrink-0" />
                  </a>
                ))}
            </div>
          </div>
        </aside>

        <section className="min-w-0 lg:col-span-8">
          <h2 className="heading text-3xl">About this game</h2>
          <p className="mt-3 max-w-[70ch] whitespace-pre-line text-[17px] leading-relaxed text-lilac">
            {game.description || game.tagline}
          </p>
          <Comments key={game.slug} slug={game.slug} title={game.title} />
        </section>
      </div>

      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="heading mb-6 text-[clamp(30px,4vw,42px)]">
            More like this
          </h2>
          <div className="shelf-grid">
            {related.map((item) => (
              <GameCard key={item.id} game={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
