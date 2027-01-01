import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { MIN_COUNT_SHOWN, type CreatorDetailPayload } from "../../shared/types";
import { IS_DEMO } from "../lib/demoMode";
import { api } from "../lib/api";
import { CreatorAvatar } from "../components/CreatorAvatar";
import { GameCard } from "../components/GameCard";
import { NotFoundPanel } from "../components/NotFoundPanel";

export const CreatorProfilePage: React.FC = () => {
  const { handle } = useParams<{ handle: string }>();
  const [data, setData] = useState<CreatorDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!handle) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    api
      .getCreator(handle)
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled)
          setError(err instanceof Error ? err.message : "Creator not found");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [handle]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1280px] px-5 py-8 motion-safe:animate-pulse">
        <div className="h-56 bg-panel" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <NotFoundPanel
        title="Creator not found"
        message={error}
        backTo="/creators"
        backLabel="Back to creators"
      />
    );
  }

  const { creator, games } = data;
  const links = [
    { url: creator.socialUrl, label: "Social profile" },
    { url: creator.websiteUrl, label: `${creator.displayName}’s website` },
  ].filter((link) => link.url);

  return (
    <>
      <section className="bg-peach text-night">
        <div className="mx-auto max-w-[1280px] px-5 pb-10 pt-5">
          <Link
            to="/creators"
            className="inline-flex min-h-11 items-center gap-2 font-semibold hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            All creators
          </Link>

          <div className="mt-4 flex flex-wrap items-center gap-x-7 gap-y-6">
            <div className="bg-night p-2">
              <CreatorAvatar
                handle={creator.handle}
                displayName={creator.displayName}
                avatarUrl={creator.avatarUrl}
                size="lg"
              />
            </div>
            <div className="min-w-0 flex-[1_1_300px]">
              <h1 className="heading text-[clamp(36px,5vw,56px)]">
                {creator.displayName}
              </h1>
              <p className="mt-1 text-lg font-semibold">@{creator.handle}</p>
              {creator.bio && (
                <p className="mt-2 max-w-xl text-[17px]">{creator.bio}</p>
              )}
              {links.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-x-6">
                  {links.map((link) => (
                    <a
                      key={link.label}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 font-semibold underline underline-offset-4"
                    >
                      {link.label}
                      <ExternalLink aria-hidden="true" className="h-4 w-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <dl className="w-full space-y-3 bg-void p-5 font-pixel text-sm sm:w-80">
              {[
                { label: "Games", value: creator.gameCount, color: "text-white" },
                ...[
                  // The public site adds up upvotes only
                  ...(IS_DEMO
                    ? []
                    : [{ label: "Plays", value: creator.totalPlays, color: "text-aqua" }]),
                  { label: "Upvotes", value: creator.totalUpvotes, color: "text-sun" },
                ].filter((stat) => stat.value >= MIN_COUNT_SHOWN),
              ].map((stat) => (
                <div
                  key={stat.label}
                  className={`flex justify-between gap-3 ${stat.color}`}
                >
                  <dt>{stat.label}</dt>
                  <dd>{stat.value.toLocaleString("en-US")}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-5 py-10">
        <h2 className="heading mb-6 text-[clamp(32px,4vw,46px)]">On the shelf</h2>
        {games.length === 0 ? (
          <p className="text-lilac">No published games from this creator yet.</p>
        ) : (
          <div className="shelf-grid">
            {games.map((game) => (
              <GameCard key={game.id} game={game} />
            ))}
          </div>
        )}
      </section>
    </>
  );
};
