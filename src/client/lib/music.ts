import { useSyncExternalStore } from "react";
import trackUrl from "../audio/midnight-rental.mp3";

/**
 * The background music. It never starts by itself: the first time someone has to press the
 * cassette. After that the choice is remembered, and the music comes back with their first
 * click or key press, because browsers keep a page silent until then.
 */

/** The loop inside the file, in seconds. The file has spare audio on both sides to hide the seam. */
const LOOP_START = 0.5;
const LOOP_LENGTH = 4130341 / 44100;
const VOLUME = 0.45;
const FADE_S = 0.4;

const STORAGE_KEY = "vibescade-music";

export type MusicStatus = "off" | "loading" | "on" | "failed";

function savedChoice(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

/** Whether music should play while this tab is in front. */
let wanted = savedChoice();
let loading = false;
let failed = false;
let context: AudioContext | null = null;
let volume: GainNode | null = null;
let tapeIn = false;

let status: MusicStatus = "off";
const listeners = new Set<() => void>();

function refreshStatus() {
  const next = failed
    ? "failed"
    : !wanted
      ? "off"
      : loading
        ? "loading"
        : tapeIn && context?.state === "running"
          ? "on"
          : "off";
  if (next === status) return;
  status = next;
  listeners.forEach((listener) => listener());
}

function fadeTo(level: number) {
  if (!context || !volume) return;
  const now = context.currentTime;
  volume.gain.cancelScheduledValues(now);
  volume.gain.setValueAtTime(volume.gain.value, now);
  volume.gain.linearRampToValueAtTime(level, now + FADE_S);
}

async function loadTape(ctx: AudioContext, output: GainNode) {
  loading = true;
  refreshStatus();
  try {
    const response = await fetch(trackUrl);
    if (!response.ok) throw new Error(`The track answered ${response.status}`);
    const source = ctx.createBufferSource();
    source.buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    source.loop = true;
    source.loopStart = LOOP_START;
    source.loopEnd = LOOP_START + LOOP_LENGTH;
    source.connect(output);
    source.start(0, LOOP_START);
    tapeIn = true;
  } catch {
    wanted = false;
    failed = true;
  }
  loading = false;
  follow();
}

/** Brings the sound in line with `wanted` and with whether this tab is in front. */
function follow() {
  if (context) {
    if (wanted && !document.hidden) {
      context.resume().catch(() => {
        // Still waiting for a click: the next one tries again
      });
      if (tapeIn) fadeTo(VOLUME);
    } else if (document.hidden) {
      void context.suspend();
    } else {
      fadeTo(0);
      setTimeout(() => {
        if (!wanted) void context?.suspend();
      }, FADE_S * 1000);
    }
  }
  refreshStatus();
}

/** Has to run inside a click or key press, or the browser will not allow sound. */
function start() {
  wanted = true;
  failed = false;
  if (!context) {
    context = new AudioContext();
    context.onstatechange = refreshStatus;
    volume = context.createGain();
    volume.gain.value = 0;
    volume.connect(context.destination);
  }
  if (!tapeIn && !loading) void loadTape(context, volume!);
  follow();
}

function stop() {
  wanted = false;
  follow();
}

export function toggleMusic() {
  if (status === "on" || status === "loading") stop();
  else start();
  try {
    localStorage.setItem(STORAGE_KEY, wanted ? "on" : "off");
  } catch {
    // Private browsing: the choice just lasts until the page closes
  }
}

const onGesture = () => {
  if (wanted && status === "off") start();
};
window.addEventListener("click", onGesture);
window.addEventListener("keydown", onGesture);

// Games open in a new tab, which hides this one. The tape carries on when the visitor is back.
document.addEventListener("visibilitychange", follow);

// Switched off in another tab
window.addEventListener("storage", (e) => {
  if (e.key === STORAGE_KEY && e.newValue === "off") stop();
});

// A clip with its sound on takes over. The music stays off until the cassette is pressed again.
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
