import { useSyncExternalStore } from "react";
import trackUrl from "../audio/eyeless.mp3";
import { DOOR_SHUT_S, playDeckSound, type DeckSound } from "./deckSounds";

/** What is on the tape. The label shows it, and the About page credits it. */
export const TRACK = { title: "Eyeless", artist: "Never Sleep" };

/**
 * The background music. It never starts by itself: the first time someone has to put the tape
 * in the player. After that the choice is remembered, and the music comes back with their first
 * click or key press, because browsers keep a page silent until then.
 */

const VOLUME = 0.45;
const FADE_S = 0.4;

const STORAGE_KEY = "vibescade-music";

/** `out`: no tape in the player. `off`: it is in, but not playing. */
export type MusicStatus = "out" | "off" | "loading" | "on" | "failed";

/** What is stored between visits. */
type Choice = "on" | "paused" | "off";

function savedChoice(): Choice {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "on" || saved === "paused" ? saved : "off";
  } catch {
    return "off";
  }
}

let inserted = savedChoice() !== "off";
/** Whether music should play while this tab is in front. */
let wanted = savedChoice() === "on";
let failed = false;
/** Streams the track, so a long one starts quickly and takes little memory. */
let audio: HTMLAudioElement | null = null;
/** For the player's own sounds, and for fades: phones ignore an audio element's own volume. */
let context: AudioContext | null = null;
let volume: GainNode | null = null;

let status: MusicStatus = inserted ? "off" : "out";
const listeners = new Set<() => void>();

function refreshStatus() {
  const next = !inserted
    ? "out"
    : failed
      ? "failed"
      : !wanted || !audio || audio.paused
        ? "off"
        : audio.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA
          ? "on"
          : "loading";
  if (next === status) return;
  status = next;
  listeners.forEach((listener) => listener());
}

function fadeTo(level: number, delay = 0) {
  if (!context || !volume) return;
  const now = context.currentTime;
  volume.gain.cancelScheduledValues(now);
  volume.gain.setValueAtTime(volume.gain.value, now + delay);
  volume.gain.linearRampToValueAtTime(level, now + delay + FADE_S);
}

function onLoadError() {
  wanted = false;
  failed = true;
  audio = null;
  refreshStatus();
}

function loadTrack() {
  context ??= new AudioContext();
  const track = new Audio(trackUrl);
  track.loop = true;
  volume = context.createGain();
  volume.gain.value = 0;
  context.createMediaElementSource(track).connect(volume).connect(context.destination);
  track.addEventListener("error", onLoadError);
  for (const event of ["play", "playing", "waiting", "canplay"]) {
    track.addEventListener(event, refreshStatus);
  }
  track.addEventListener("pause", () => {
    // Paused from outside the page, such as with a headphone button or by a phone call
    if (track.paused && !document.hidden) wanted = false;
    refreshStatus();
  });
  audio = track;
}

/** Brings the sound in line with `wanted` and with whether this tab is in front. */
function follow() {
  if (audio && context) {
    if (wanted && !document.hidden) {
      void context.resume();
      audio.play().catch(() => {
        // Still waiting for a click: the next one tries again. Load errors have their own event.
      });
      fadeTo(VOLUME);
    } else if (document.hidden) {
      audio.pause();
    } else {
      fadeTo(0);
      setTimeout(() => {
        if (!wanted) audio?.pause();
      }, FADE_S * 1000);
    }
  }
  refreshStatus();
}

/** Has to run inside a click or key press, or the browser will not allow sound. */
function start() {
  wanted = true;
  failed = false;
  if (!audio) loadTrack();
  follow();
}

function stop() {
  wanted = false;
  follow();
}

function saveChoice() {
  const choice: Choice = !inserted ? "off" : wanted ? "on" : "paused";
  try {
    localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    // Private browsing: the choice just lasts until the page closes
  }
}

/** Plays one of the player's own sounds. It is skipped if the browser does not allow sound yet. */
export function soundDeck(sound: DeckSound) {
  const deck = (context ??= new AudioContext());
  const asked = performance.now();
  void deck.resume().then(() => {
    if (performance.now() - asked < 250) playDeckSound(deck, sound);
  });
}

/** Puts the tape in, which starts it once the door has closed. */
export function insertTape() {
  inserted = true;
  soundDeck("insert");
  start();
  fadeTo(VOLUME, DOOR_SHUT_S);
  saveChoice();
}

/** Takes the tape out. Put back in, it carries on where it was. */
export function ejectTape() {
  inserted = false;
  stop();
  saveChoice();
}

/** The play and pause key. It does nothing without a tape. */
export function togglePlay() {
  if (!inserted) return;
  if (status === "on" || status === "loading") stop();
  else start();
  saveChoice();
}

const onGesture = () => {
  if (wanted && status === "off") start();
};
window.addEventListener("click", onGesture);
window.addEventListener("keydown", onGesture);

// Games open in a new tab, which hides this one. The tape carries on when the visitor is back.
document.addEventListener("visibilitychange", follow);

// Paused or taken out in another tab
window.addEventListener("storage", (e) => {
  if (e.key !== STORAGE_KEY || e.newValue === "on") return;
  inserted = e.newValue === "paused";
  stop();
});

// A clip with its sound on takes over. The music stays off until play is pressed again.
const onClipSound = (e: Event) => {
  const clip = e.target;
  if (clip instanceof HTMLVideoElement && !clip.paused && !clip.muted && clip.volume > 0) stop();
};
document.addEventListener("play", onClipSound, true);
document.addEventListener("volumechange", onClipSound, true);
// What happens in a video embedded from X is hidden from this page, apart from the click into it
window.addEventListener("blur", () => {
  if (document.activeElement instanceof HTMLIFrameElement) stop();
});

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useMusic = () => useSyncExternalStore(subscribe, () => status);
