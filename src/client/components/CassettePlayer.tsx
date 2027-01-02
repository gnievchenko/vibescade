import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Minus, Pause, Play } from "lucide-react";
import { ejectTape, insertTape, soundDeck, togglePlay, TRACK, useMusic } from "../lib/music";
import { loadDeckSounds } from "../lib/deckSounds";

/** Sizes in pixels. The tape is placed by hand, both in the window and next to the player. */
const DECK = { width: 232, height: 184 };
const TAPE = { width: 124, height: 80 };
const IN_WINDOW = { left: 16, top: 42 };
/** The tape's compartment, with a small margin around the tape. */
const WINDOW = { left: 8, top: 36, width: TAPE.width + 16, height: TAPE.height + 12 };
const GAP = 8;
/** How far outside the player a dropped tape still goes in. */
const REACH = 20;
/** A pointer that moved less than this pressed, and did not drag. */
const PRESS_PX = 5;

/** Where the player stands, as a share of the free space, so it always fits the window. */
interface Place {
  open: boolean;
  x: number;
  y: number;
}

const PLACE_KEY = "vibescade-player";

/** Phones start with it put away, because it would cover the games. */
function savedPlace(): Place {
  const wide = window.matchMedia("(width >= 48rem)").matches;
  const start: Place = { open: wide, x: wide ? 0 : 0.5, y: 1 };
  try {
    return { ...start, ...JSON.parse(localStorage.getItem(PLACE_KEY) ?? "{}") };
  } catch {
    return start;
  }
}

let place = savedPlace();
const listeners = new Set<() => void>();

function movePlayer(change: Partial<Place>) {
  place = { ...place, ...change };
  try {
    localStorage.setItem(PLACE_KEY, JSON.stringify(place));
  } catch {
    // Private browsing: it just stays there until the page closes
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const usePlace = () => useSyncExternalStore(subscribe, () => place);

const clamp = (share: number) => Math.min(1, Math.max(0, share));

/** The hub of a reel, with its teeth. */
const Reel: React.FC<{ x: number; y: number; r: number; turning: boolean }> = ({
  x,
  y,
  r,
  turning,
}) => (
  <g className={turning ? "reel reel-on" : "reel"}>
    <circle cx={x} cy={y} r={r} fill="#fff7e6" />
    <path
      d={[0, 60, 120]
        .map((deg) => {
          const a = (deg * Math.PI) / 180;
          const dx = Math.cos(a) * r * 0.75;
          const dy = Math.sin(a) * r * 0.75;
          return `M${x - dx} ${y - dy}L${x + dx} ${y + dy}`;
        })
        .join("")}
      stroke="#150527"
      strokeWidth={r * 0.3}
    />
  </g>
);

const Tape: React.FC<{ turning: boolean }> = ({ turning }) => (
  <svg viewBox="0 0 124 80" aria-hidden="true" className="block h-full w-full">
    <rect x="1" y="1" width="122" height="78" rx="5" fill="#2b2233" stroke="#150527" strokeWidth="2" />
    <rect x="7" y="6" width="110" height="54" rx="2" fill="#fff7e6" />
    <text x="12" y="18.5" fill="#23093f" fontSize="13.5" fontWeight="800" fontStyle="italic">
      {TRACK.title}
    </text>
    <text x="12" y="28.5" fill="#23093f" fontSize="10" fontWeight="600">
      {TRACK.artist}
    </text>
    <path d="M7 32h110v5H7z" fill="#ffd23f" />
    <path d="M7 37h110v5H7z" fill="#ff8f4d" />
    <path d="M7 42h110v18H7z" fill="#ff3d81" />
    <rect x="27" y="34" width="70" height="23" rx="11.5" fill="#150527" />
    <path d="M51 38h22v15H51z" fill="#4a2a63" />
    <Reel x={39} y={45.5} r={8} turning={turning} />
    <Reel x={85} y={45.5} r={8} turning={turning} />
    <path d="M26 78l5-13h62l5 13z" fill="#4b3f57" />
    {[40, 62, 84].map((x) => (
      <circle key={x} cx={x} cy="72" r="2.2" fill="#150527" />
    ))}
  </svg>
);

/** Opens the player where it is put away: on phones, and after someone hid it. */
export const MusicButton: React.FC<{ className?: string; onPress?: () => void }> = ({
  className = "",
  onPress,
}) => {
  const { open } = usePlace();
  const playing = useMusic() === "on";
  return (
    <button
      type="button"
      onClick={() => {
        movePlayer({ open: !open });
        onPress?.();
      }}
      aria-expanded={open}
      aria-label="Cassette player"
      className={`btn btn-dark px-2.5 text-[15px] ${className}`}
    >
      <svg viewBox="0 0 64 42" aria-hidden="true" className="w-9 shrink-0">
        <rect width="64" height="42" rx="3" fill="#fff7e6" />
        <path d="M5 5h54v6H5z" fill="#ffd23f" />
        <path d="M5 11h54v5H5z" fill="#ff8f4d" />
        <path d="M5 16h54v5H5z" fill="#ff3d81" />
        <rect x="11" y="13" width="42" height="17" rx="8.5" fill="#150527" />
        <Reel x={20} y={21.5} r={6} turning={playing} />
        <Reel x={44} y={21.5} r={6} turning={playing} />
        <path d="M15 42l3-8h28l3 8z" fill="#d3c2ec" />
      </svg>
      <span className="max-[374px]:hidden">Music</span>
    </button>
  );
};

/** A player that can be moved around the page. Dragging the tape into it starts the music. */
export const CassettePlayer: React.FC = () => {
  const { open, x, y } = usePlace();
  const status = useMusic();
  const deckRef = useRef<HTMLDivElement>(null);
  const tapeRef = useRef<HTMLButtonElement>(null);
  /** How far the tape has been pulled from where it was, while it is being dragged. */
  const [pull, setPull] = useState<{ x: number; y: number } | null>(null);
  const [overDeck, setOverDeck] = useState(false);
  const tapeGrip = useRef<{ x: number; y: number } | null>(null);
  const deckGrip = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const dragged = useRef(false);

  useEffect(() => {
    if (open) loadDeckSounds();
  }, [open]);

  if (!open) {
    return <MusicButton className="!fixed bottom-4 left-2 z-30 hidden md:inline-flex" />;
  }

  const inside = status !== "out";
  // Near the top of the window there is no room above the player
  const below = y < 0.4;
  const rest = inside
    ? IN_WINDOW
    : { left: (DECK.width - TAPE.width) / 2, top: below ? DECK.height + GAP : -TAPE.height - GAP };

  const reachesDeck = () => {
    const tape = tapeRef.current?.getBoundingClientRect();
    const deck = deckRef.current?.getBoundingClientRect();
    if (!tape || !deck) return false;
    const middleX = tape.left + tape.width / 2;
    const middleY = tape.top + tape.height / 2;
    return (
      middleX > deck.left - REACH &&
      middleX < deck.right + REACH &&
      middleY > deck.top - REACH &&
      middleY < deck.bottom + REACH
    );
  };

  const onTapeDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    tapeGrip.current = { x: e.clientX, y: e.clientY };
    dragged.current = false;
  };
  const onTapeMove = (e: React.PointerEvent) => {
    const grip = tapeGrip.current;
    if (!grip) return;
    const moved = { x: e.clientX - grip.x, y: e.clientY - grip.y };
    if (!dragged.current && Math.hypot(moved.x, moved.y) < PRESS_PX) return;
    // The door opens as soon as the tape is pulled
    if (!dragged.current && inside) soundDeck("eject");
    dragged.current = true;
    setPull(moved);
    setOverDeck(reachesDeck());
  };
  const onTapeUp = () => {
    if (!tapeGrip.current) return;
    tapeGrip.current = null;
    setPull(null);
    setOverDeck(false);
    if (!dragged.current) return;
    const dropIn = reachesDeck();
    if (dropIn && !inside) insertTape();
    if (dropIn && inside) soundDeck("insert");
    if (!dropIn && inside) ejectTape();
  };
  const onTapeCancel = () => {
    tapeGrip.current = null;
    setPull(null);
    setOverDeck(false);
  };
  /** Pressing the tape does the same as dragging it, also from a keyboard. */
  const onTapeClick = (e: React.MouseEvent) => {
    if (dragged.current && e.detail > 0) return;
    if (inside) togglePlay();
    else insertTape();
  };

  const moveTo = (left: number, top: number) => {
    const deck = deckRef.current;
    const room = deck?.offsetParent;
    if (!deck || !room) return;
    movePlayer({
      x: clamp(left / Math.max(1, room.clientWidth - deck.offsetWidth)),
      y: clamp(top / Math.max(1, room.clientHeight - deck.offsetHeight)),
    });
  };
  const deckSpot = () => {
    const deck = deckRef.current!.getBoundingClientRect();
    const room = deckRef.current!.offsetParent!.getBoundingClientRect();
    return { left: deck.left - room.left, top: deck.top - room.top };
  };
  const onDeckDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest("[data-key]")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    deckGrip.current = { x: e.clientX, y: e.clientY, ...deckSpot() };
  };
  const onDeckMove = (e: React.PointerEvent) => {
    const grip = deckGrip.current;
    if (grip) moveTo(grip.left + e.clientX - grip.x, grip.top + e.clientY - grip.y);
  };
  const onDeckUp = () => {
    deckGrip.current = null;
  };
  const onGripKey = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!step) return;
    e.preventDefault();
    const { left, top } = deckSpot();
    moveTo(left + step[0] * 24, top + step[1] * 24);
  };

  const playing = status === "on" || status === "loading";
  return (
    <div className="pointer-events-none fixed inset-x-2 bottom-3 top-[76px] z-30">
      <section
        ref={deckRef}
        aria-label="Cassette player"
        onPointerDown={onDeckDown}
        onPointerMove={onDeckMove}
        onPointerUp={onDeckUp}
        onPointerCancel={onDeckUp}
        className="deck pointer-events-auto absolute cursor-grab touch-none select-none rounded-[10px] active:cursor-grabbing"
        style={{
          width: DECK.width,
          height: DECK.height,
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          translate: `${x * -100}% ${y * -100}%`,
          boxSizing: "border-box",
        }}
      >
        <div className="absolute inset-x-0 top-0 flex h-9 items-center text-ink">
          <button
            type="button"
            onKeyDown={onGripKey}
            aria-label="Move the player with the arrow keys"
            className="flex h-full flex-1 cursor-[inherit] items-center gap-2 pl-3"
          >
            <span className="heading text-[15px]">VIBESCADE</span>
            <span aria-hidden="true" className="h-2.5 flex-1 border-y-2 border-ink/40" />
          </button>
          <button
            type="button"
            data-key
            onClick={() => movePlayer({ open: false })}
            aria-label="Put the player away"
            title="Put the player away"
            className="flex h-full w-10 items-center justify-center hover:text-[#97195a]"
          >
            <Minus aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
          </button>
        </div>

        {/* The compartment, with the two spindles that turn the reels */}
        <div aria-hidden="true" className="deck-window absolute" style={WINDOW}>
          <svg viewBox="0 0 140 92" className="absolute -left-[3px] -top-[3px] h-[92px] w-[140px]">
            {[47, 93].map((spindle) => (
              <g key={spindle}>
                <circle cx={spindle} cy="51.5" r="7" fill="#3a1766" />
                <circle cx={spindle} cy="51.5" r="4" fill="#d3c2ec" />
              </g>
            ))}
          </svg>
        </div>

        <div aria-hidden="true" className="absolute right-3 top-10 w-[58px]">
          <div className="deck-grille h-[63px]" />
          <div className="mt-2 flex items-center justify-between font-pixel text-[7px] text-ink">
            STEREO
            <span
              className={`h-2 w-2 rounded-full border border-ink ${playing ? "bg-hot" : "bg-[#7d679f]"}`}
            />
          </div>
        </div>

        <div className="absolute inset-x-2 top-[132px] flex gap-2">
          <button
            type="button"
            data-key
            disabled={!inside}
            onClick={togglePlay}
            className={`deck-key deck-key-play flex-1 ${playing ? "deck-key-down" : ""}`}
          >
            {playing ? (
              <Pause aria-hidden="true" className="h-4 w-4" fill="currentColor" />
            ) : (
              <Play aria-hidden="true" className="h-4 w-4" fill="currentColor" />
            )}
            {status === "loading" ? "Loading" : status === "failed" ? "Try again" : playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            data-key
            disabled={!inside}
            onClick={() => {
              soundDeck("eject");
              ejectTape();
            }}
            className="deck-key w-[88px]"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="h-3.5 w-3.5" fill="currentColor">
              <path d="M8 1l7 8H1zM1 11.5h14V15H1z" />
            </svg>
            Eject
          </button>
        </div>

        <button
          ref={tapeRef}
          type="button"
          data-key
          onPointerDown={onTapeDown}
          onPointerMove={onTapeMove}
          onPointerUp={onTapeUp}
          onPointerCancel={onTapeCancel}
          onClick={onTapeClick}
          aria-label={`${TRACK.title} by ${TRACK.artist}. ${
            !inside ? "Put the tape in and play" : playing ? "Pause" : "Play"
          }`}
          className={`absolute cursor-grab touch-none active:cursor-grabbing ${
            pull ? "z-10" : "tape-slides"
          } ${inside && !pull ? "" : "drop-shadow-[4px_4px_0_#150527aa]"}`}
          style={{
            width: TAPE.width,
            height: TAPE.height,
            ...rest,
            translate: pull ? `${pull.x}px ${pull.y}px` : "0px 0px",
          }}
        >
          <Tape turning={status === "on" && !pull} />
        </button>

        {/* The door is hinged at the bottom. It stands open until there is a tape behind it. */}
        <div className="pointer-events-none absolute [perspective:900px] [perspective-origin:50%_0]" style={WINDOW}>
          <div
            className={`deck-door flex h-full items-end justify-center pb-1.5 text-[12.5px] font-semibold ${
              inside && !pull ? "" : overDeck ? "deck-door-wide text-sun" : "deck-door-open text-white"
            }`}
          >
            {!inside && (overDeck ? "Let go to play" : "Drag the tape in")}
          </div>
        </div>
      </section>
    </div>
  );
};
