import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { formatCompactNumber, type GameItem } from "../../shared/types";
import { Logo } from "./Logo";
import { PlayLink } from "./PlayLink";
import { SunsetScene } from "./SunsetScene";
import { UpvoteButton } from "./UpvoteButton";

/** How long a game stays up when its clip is missing or will not play. */
const STALLED_MS = 8000;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The banner at the top of the homepage, with the hand-picked games in a carousel. */
export const HeroCarousel: React.FC<{ games: GameItem[] }> = ({ games }) => (
  <section className="relative overflow-hidden bg-dusk">
    <SunsetScene className="absolute inset-0 h-full w-full" />

    <div className="relative mx-auto max-w-[1000px] px-5 pb-14 pt-6 sm:pt-8">
      <h1>
        <Logo tagline="play in your browser" className="mx-auto block w-full max-w-[900px]" />
      </h1>

      {games.length > 0 && <Carousel games={games} />}
    </div>
  </section>
);

const Carousel: React.FC<{ games: GameItem[] }> = ({ games }) => {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  // Where the carousel is headed, which runs ahead of `active` while it scrolls
  const target = useRef(0);
  const settle = useRef<number | undefined>(undefined);
  // Moves on each time a clip ends, until the visitor pauses it
  const [playing, setPlaying] = useState(true);
  const [focused, setFocused] = useState(false);
  const many = games.length > 1;

  const goTo = (index: number) => {
    const el = track.current;
    if (!el) return;
    target.current = (index + games.length) % games.length;
    el.scrollTo({
      left: target.current * el.clientWidth,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const turning = many && playing && !focused;

  // The clip on show moves the carousel on when it ends. This covers one that never plays.
  const lastProgress = useRef(0);
  useEffect(() => {
    lastProgress.current = Date.now();
    if (!turning) return;
    const timer = window.setInterval(() => {
      if (document.hidden) lastProgress.current = Date.now();
      else if (Date.now() - lastProgress.current >= STALLED_MS) goTo(target.current + 1);
    }, 500);
    return () => window.clearInterval(timer);
  }, [active, turning]);

  // A resize changes the slide width, so line the current game up again
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const observer = new ResizeObserver(() => {
      el.scrollTo({ left: target.current * el.clientWidth, behavior: "instant" });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Our picks"
      className="mt-9 sm:mt-12"
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
    >
      <div
        ref={track}
        className="flex snap-x snap-mandatory overflow-x-auto bg-ink shadow-[12px_14px_0_#15052788] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => {
          const el = e.currentTarget;
          const nearest = Math.round(el.scrollLeft / el.clientWidth);
          setActive(nearest);
          // Once settled, note the game: after a swipe it is not the one last headed for
          window.clearTimeout(settle.current);
          settle.current = window.setTimeout(() => {
            target.current = nearest;
          }, 150);
        }}
      >
        {games.map((game, index) => (
          <Slide
            key={game.slug}
            game={game}
            active={index === active}
            label={`${index + 1} of ${games.length}`}
            onClipProgress={() => {
              lastProgress.current = Date.now();
            }}
            onClipEnd={(clip) => {
              if (turning) goTo(target.current + 1);
              else void clip.play();
            }}
          />
        ))}
      </div>

      {many && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => goTo(target.current - 1)}
            aria-label="Previous game"
            className="btn btn-sun w-12 px-0"
          >
            <ChevronLeft aria-hidden="true" className="h-6 w-6" strokeWidth={3} />
          </button>
          <div className="flex">
            {games.map((game, index) => (
              <button
                key={game.slug}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Show ${game.title}`}
                aria-current={index === active}
                className="group flex h-11 items-center px-1.5"
              >
                <span
                  className={`block h-3.5 border-2 border-ink transition-[width] motion-reduce:transition-none ${
                    index === active
                      ? "w-10 bg-sun"
                      : "w-5 bg-paper group-hover:bg-aqua"
                  }`}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => goTo(target.current + 1)}
            aria-label="Next game"
            className="btn btn-sun w-12 px-0"
          >
            <ChevronRight aria-hidden="true" className="h-6 w-6" strokeWidth={3} />
          </button>
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            aria-label={playing ? "Stop changing games" : "Change games automatically"}
            className="btn btn-dark w-12 px-0"
          >
            {playing ? (
              <Pause aria-hidden="true" className="h-5 w-5" />
            ) : (
              <Play aria-hidden="true" className="h-5 w-5" />
            )}
          </button>
        </div>
      )}
    </div>
  );
};

const Slide: React.FC<{
  game: GameItem;
  active: boolean;
  label: string;
  onClipProgress: () => void;
  onClipEnd: (clip: HTMLVideoElement) => void;
}> = ({ game, active, label, onClipProgress, onClipEnd }) => (
  <div
    role="group"
    aria-roledescription="slide"
    aria-label={label}
    inert={!active}
    className="flex w-full shrink-0 snap-start snap-always flex-col md:flex-row"
  >
    <Link
      to={`/games/${game.slug}`}
      aria-label={`About ${game.title}`}
      className="block aspect-video min-w-0 p-2.5 md:w-[56%]"
    >
      {/* Only the game on show loads and plays its clip */}
      {game.videoUrl && active ? (
        <video
          src={game.videoUrl}
          poster={game.thumbnailUrl}
          autoPlay
          muted
          playsInline
          onTimeUpdate={onClipProgress}
          onEnded={(e) => onClipEnd(e.currentTarget)}
          className="h-full w-full object-cover"
        />
      ) : (
        <img
          src={game.thumbnailUrl}
          alt=""
          className="h-full w-full object-cover"
        />
      )}
    </Link>

    <div className="flex min-w-0 flex-1 flex-col px-6 pb-7 pt-5">
      <h2 className="heading text-[clamp(32px,4vw,42px)] text-sun">
        <Link to={`/games/${game.slug}`}>{game.title}</Link>
      </h2>
      <p className="mt-2 text-[17px]">{game.tagline}</p>
      <p className="mt-2 text-blush">
        One of our picks, by{" "}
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
      <div className="mt-auto flex flex-wrap gap-4 pt-5">
        <PlayLink
          game={game}
          className="btn btn-hot min-h-[50px] px-7 text-[22px]"
        >
          Play now
        </PlayLink>
        <UpvoteButton game={game} className="min-h-[50px] px-5" />
      </div>
    </div>
  </div>
);
