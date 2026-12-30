import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  formatCompactNumber,
  getCategoryLabels,
  MIN_PLAYS_SHOWN,
  type GameItem,
} from "../../shared/types";
import { getCategoryColor } from "./CategoryIcon";
import { ControlsNote } from "./ControlsNote";
import { CreatorAvatar } from "./CreatorAvatar";
import { UpvoteButton } from "./UpvoteButton";

interface GameCardProps {
  game: GameItem;
  rank?: number;
  /** Stickers on the box. */
  isNew?: boolean;
  isPick?: boolean;
  onUpvoteChange?: (slug: string, upvoted: boolean, upvoteCount: number) => void;
}

/** A game as a VHS box on a shelf. Hovering or focusing it plays the gameplay clip. */
export const GameCard: React.FC<GameCardProps> = ({
  game,
  rank,
  isNew = false,
  isPick = false,
  onUpvoteChange,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hovering, setHovering] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  const color = getCategoryColor(game.category);
  const showVideo = hovering && videoReady;

  const startPreview = () => {
    setHovering(true);
    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => {
        // Ignore autoplay restrictions if any
      });
    }
  };

  const stopPreview = () => {
    setHovering(false);
    videoRef.current?.pause();
  };

  return (
    <article className="flex min-w-0 flex-col pb-6">
      <Link
        to={`/games/${game.slug}`}
        onMouseEnter={startPreview}
        onMouseLeave={stopPreview}
        onFocus={startPreview}
        onBlur={stopPreview}
        className="vhs relative grid aspect-[3/4] grid-cols-[30px_minmax(0,1fr)] bg-ink text-night shadow-[8px_0_14px_#0007]"
      >
        {/* Spine */}
        <span
          className={`flex rotate-180 items-center justify-between overflow-hidden whitespace-nowrap border-l-[3px] border-ink/30 pb-3 pt-3 text-[13px] font-semibold [writing-mode:vertical-rl] ${color}`}
        >
          <span>{getCategoryLabels(game)}</span>
          {rank !== undefined && <span>No. {rank}</span>}
        </span>

        {/* Cover */}
        <span className="flex min-h-0 flex-col">
          <strong className="heading line-clamp-3 shrink-0 px-2.5 pb-3 pt-2.5 text-[clamp(18px,2vw,23px)] text-white">
            {game.title}
          </strong>
          <span className="relative min-h-0 flex-1 overflow-hidden">
            <img
              src={game.thumbnailUrl}
              alt=""
              loading="lazy"
              style={{ objectPosition: game.thumbnailPosition }}
              className="absolute inset-0 h-full w-full object-cover"
            />
            {game.videoUrl && (
              <video
                ref={videoRef}
                src={game.videoUrl}
                muted
                loop
                playsInline
                preload="metadata"
                onCanPlay={() => setVideoReady(true)}
                className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
                  showVideo ? "opacity-100" : "opacity-0"
                }`}
              />
            )}
            {(isNew || isPick) && (
              <span className="absolute right-2 top-2 flex flex-col items-end gap-1.5 text-[13px] font-bold leading-none">
                {isPick && (
                  <span className="-rotate-3 bg-sun px-2 py-1 shadow-[2px_2px_0_#150527]">
                    Staff pick
                  </span>
                )}
                {isNew && (
                  <span className="rotate-3 bg-peach px-2 py-1 shadow-[2px_2px_0_#150527]">
                    NEW
                  </span>
                )}
              </span>
            )}
            {game.playCount >= MIN_PLAYS_SHOWN && (
              <span className={`absolute bottom-3 left-0 px-3 py-0.5 font-semibold ${color}`}>
                {formatCompactNumber(game.playCount)}{" "}
                plays
              </span>
            )}
          </span>
        </span>
      </Link>

      <div aria-hidden="true" className="shelf-edge" />

      <ControlsNote game={game} className="pt-2 text-sm" />

      <div className="flex items-center justify-between gap-2 pt-1">
        <Link
          to={`/creators/${game.creator.handle}`}
          className="flex min-w-0 flex-col gap-1 py-1 hover:text-sun sm:flex-row sm:items-center sm:gap-2 sm:py-2"
        >
          <CreatorAvatar
            handle={game.creator.handle}
            displayName={game.creator.displayName}
            avatarUrl={game.creator.avatarUrl}
            size="xs"
          />
          <span className="min-w-0 truncate text-sm sm:text-base">@{game.creator.handle}</span>
        </Link>
        <UpvoteButton game={game} onUpvoteChange={onUpvoteChange} />
      </div>
    </article>
  );
};
