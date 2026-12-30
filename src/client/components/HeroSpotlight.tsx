import React from "react";
import { Link } from "react-router-dom";
import { formatCompactNumber, type GameItem } from "../../shared/types";
import { IS_DEMO } from "../lib/demoMode";
import { Logo } from "./Logo";
import { PlayLink } from "./PlayLink";
import { SunsetScene } from "./SunsetScene";
import { UpvoteButton } from "./UpvoteButton";

export const HeroSpotlight: React.FC<{
  game: GameItem | null;
  onUpvoteChange?: (slug: string, upvoted: boolean, upvoteCount: number) => void;
}> = ({ game, onUpvoteChange }) => (
  <section className="relative overflow-hidden bg-dusk">
    <SunsetScene className="absolute inset-0 h-full w-full" />

    <div className="relative mx-auto max-w-[1000px] px-5 pb-14 pt-6 sm:pt-8">
      <h1>
        <Logo tagline="the arcade for vibecoded games" className="mx-auto block w-full max-w-[900px]" />
      </h1>

      {game && (
        <div className="mt-9 flex flex-wrap shadow-[12px_14px_0_#15052788] sm:mt-12">
          <Link
            to={`/games/${game.slug}`}
            aria-label={`About ${game.title}`}
            className="block min-w-0 flex-[1_1_380px] bg-ink p-2.5"
          >
            {game.videoUrl ? (
              <video
                src={game.videoUrl}
                poster={game.thumbnailUrl}
                autoPlay
                muted
                loop
                playsInline
                className="h-full min-h-[210px] w-full object-cover"
              />
            ) : (
              <img
                src={game.thumbnailUrl}
                alt=""
                className="h-full min-h-[210px] w-full object-cover"
              />
            )}
          </Link>

          <div className="min-w-0 flex-[1_1_320px] bg-ink px-6 pb-7 pt-5">
            <h2 className="heading text-[clamp(32px,4vw,42px)] text-sun">
              <Link to={`/games/${game.slug}`}>{game.title}</Link>
            </h2>
            <p className="mt-2 text-[17px]">{game.tagline}</p>
            <p className="mt-2 text-blush">
              {IS_DEMO ? "Our pick right now" : "The hottest game right now"}, by{" "}
              <Link
                to={`/creators/${game.creator.handle}`}
                className="font-semibold underline underline-offset-4 hover:text-sun"
              >
                {game.creator.displayName}
              </Link>
              .
              {game.playCount > 0 &&
                ` ${formatCompactNumber(game.playCount)} ${game.playCount === 1 ? "play" : "plays"}.`}
            </p>
            <div className="mt-5 flex flex-wrap gap-4">
              <PlayLink
                game={game}
                className="btn btn-hot min-h-[50px] px-7 text-[22px]"
              >
                Play now
              </PlayLink>
              <UpvoteButton
                game={game}
                onUpvoteChange={onUpvoteChange}
                className="min-h-[50px] px-5"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  </section>
);
