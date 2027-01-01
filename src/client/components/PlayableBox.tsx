import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  formatCompactNumber,
  MIN_COUNT_SHOWN,
  type GameItem,
} from "../../shared/types";
import { getCategoryColor } from "./CategoryIcon";
import { GameBox } from "./GameBox";

interface PlayableBoxProps {
  game: GameItem;
  rank?: number;
  /** Stickers on the box. */
  isNew?: boolean;
  isPick?: boolean;
}

/** A game's VHS box, linked to its page. Hovering or focusing it plays the gameplay clip. */
export const PlayableBox: React.FC<PlayableBoxProps> = ({
  game,
  rank,
  isNew = false,
  isPick = false,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hovering, setHovering] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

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
    <Link
      to={`/games/${game.slug}`}
      onMouseEnter={startPreview}
      onMouseLeave={stopPreview}
      onFocus={startPreview}
      onBlur={stopPreview}
      className="vhs block"
    >
      <GameBox
        game={game}
        rank={rank}
        stickers={
          (isNew || isPick) && (
            <>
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
            </>
          )
        }
        overArt={
          <>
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
            {game.playCount >= MIN_COUNT_SHOWN && (
              <span
                className={`absolute bottom-3 left-0 px-3 py-0.5 font-semibold text-night ${getCategoryColor(game.category)}`}
              >
                {formatCompactNumber(game.playCount)} plays
              </span>
            )}
          </>
        }
      />
    </Link>
  );
};
