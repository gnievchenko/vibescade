import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { GameItem } from "../../shared/types";
import { HERO_WORDMARK_ID } from "../lib/useTravelingLogo";
import { ControlsNote } from "./ControlsNote";
import { Logo, LogoTagline } from "./Logo";
import { PlayLink } from "./PlayLink";
import { HERO_GRID, SunsetScene } from "./SunsetScene";

/** How long a game stays up when its clip is missing or will not play. */
const STALLED_MS = 8000;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The banner at the top of the homepage: the logo, and the hand-picked games in a carousel. */
export const HeroCarousel: React.FC<{ games: GameItem[] }> = ({ games }) => (
  <section className="relative overflow-x-clip bg-dusk">
    <SunsetScene />

    <div className={`${HERO_GRID} relative items-center gap-y-5 pb-4 pt-[43px] sm:pt-14 lg:py-4`}>
      <h1 className="lg:-mt-[5px]">
        <div className="relative mx-auto w-full max-w-[270px] sm:max-w-[400px] lg:max-w-[416px]">
          {/* Where the wordmark sits above the tagline, as shares of the tagline's box */}
          <div className="absolute left-[3%] top-[4.65%] w-[94%]">
            <div id={HERO_WORDMARK_ID} className="pointer-events-none relative">
              <Logo className="block h-auto w-full" />
            </div>
          </div>
          <LogoTagline className="relative block w-full">
            the internet’s weirdest little arcade
          </LogoTagline>
        </div>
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
      className="mx-auto w-full min-w-0 max-w-[660px] bg-ink shadow-[8px_8px_0_#15052788]"
      onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
    >
      <div
        ref={track}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
        <div className="flex items-center justify-center gap-1 px-2 sm:px-3">
          <span className="mr-auto hidden whitespace-nowrap pl-2 font-semibold text-blush sm:block">Now playing</span>
          <button
            type="button"
            onClick={() => goTo(target.current - 1)}
            aria-label="Previous game"
            className={ARROW}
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
                  className={`block h-2.5 transition-[width] motion-reduce:transition-none ${
                    index === active ? "w-8 bg-sun" : "w-4 bg-lilac group-hover:bg-aqua"
                  }`}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => goTo(target.current + 1)}
            aria-label="Next game"
            className={ARROW}
          >
            <ChevronRight aria-hidden="true" className="h-6 w-6" strokeWidth={3} />
          </button>
          <button
            type="button"
            onClick={() => setPlaying(!playing)}
            aria-label={playing ? "Stop changing games" : "Change games automatically"}
            className={ARROW}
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

const ARROW = "flex h-11 w-11 items-center justify-center hover:text-sun";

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
    className="flex w-full shrink-0 snap-start snap-always flex-col lg:flex-row"
  >
    <Link
      to={`/games/${game.slug}`}
      aria-label={`About ${game.title}`}
      className="relative mx-2.5 mt-2.5 block aspect-[2/1] sm:aspect-[2.2/1] lg:mr-0 lg:aspect-auto lg:h-[204px] lg:w-[58%]"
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
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : (
        <img
          src={game.thumbnailUrl}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
    </Link>

    <div className="flex min-w-0 flex-1 items-center gap-4 px-4 pt-3 sm:px-5 lg:flex-col lg:items-start lg:justify-center lg:gap-3">
      <div className="min-w-0 flex-1 lg:w-full lg:flex-none">
        <h2 className="heading line-clamp-2 pr-1 text-[26px] leading-tight text-sun sm:text-[32px] lg:text-[28px]">
          <Link to={`/games/${game.slug}`}>{game.title}</Link>
        </h2>
        <p className="truncate text-blush">
          by{" "}
          <Link
            to={`/creators/${game.creator.handle}`}
            className="font-semibold underline underline-offset-4 hover:text-sun"
          >
            {game.creator.displayName}
          </Link>
        </p>
        <ControlsNote game={game} className="mt-0.5 text-sm" />
      </div>
      <PlayLink game={game} className="btn btn-hot min-h-[50px] shrink-0 px-4 text-lg sm:px-5 sm:text-xl">
        Play now
      </PlayLink>
    </div>
  </div>
);
